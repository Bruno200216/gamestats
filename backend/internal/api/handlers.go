package api

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"gamestats/internal/models"
	"gamestats/internal/services"
	"gamestats/internal/util"
)

type App struct {
	DB *gorm.DB
}

func (a *App) RegisterRoutes(r *gin.Engine) {
	r.GET("/health", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"ok": true}) })

	r.GET("/players", a.listPlayers)
	r.POST("/players", a.createPlayer)
	r.PUT("/players/:id", a.updatePlayer)
	r.DELETE("/players/:id", a.deletePlayer)

	r.GET("/games", a.listGames)
	r.GET("/games/:id", a.getGame)
	r.POST("/games", a.createGame)
	r.PUT("/games/:id", a.updateGame)
	r.DELETE("/games/:id", a.deleteGame)

	r.GET("/lobbies", a.listLobbies)
	r.GET("/lobbies/:id", a.getLobby)
	r.POST("/lobbies", a.createLobby)
	r.PUT("/lobbies/:id", a.updateLobby)
	r.DELETE("/lobbies/:id", a.deleteLobby)
}

// Players
type PlayerStats struct {
	models.Player
	TotalWins     int     `json:"total_wins"`
	AveragePoints float64 `json:"average_points"`
}

func (a *App) listPlayers(c *gin.Context) {
	var players []models.Player
	if err := a.DB.Order("name asc").Find(&players).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Calculate stats for each player
	var result []PlayerStats
	for _, p := range players {
		stats := PlayerStats{Player: p}

		// Get all games where player participated
		var games []models.PochaGame
		like := "," + fmt.Sprintf("%d", p.ID) + ","
		a.DB.Where("players_csv LIKE ?", "%"+like+"%").Find(&games)

		totalPoints := 0
		totalGames := len(games)
		totalWins := 0

		for _, game := range games {
			// Parse player IDs from CSV
			pids := util.CSVToUIntSlice(strings.Trim(game.PlayersCSV, ","))

			// Find player index in this game
			playerIdx := -1
			for i, pid := range pids {
				if pid == p.ID {
					playerIdx = i
					break
				}
			}

			if playerIdx >= 0 {
				// Calculate total points for this player in this game
				gamePoints := 0
				for _, roundPoints := range game.Points {
					if playerIdx < len(roundPoints) {
						gamePoints += roundPoints[playerIdx]
					}
				}
				totalPoints += gamePoints

				// Check if this player won (compare with all other players)
				isWinner := true
				for idx := range pids {
					if idx != playerIdx {
						otherPoints := 0
						for _, roundPoints := range game.Points {
							if idx < len(roundPoints) {
								otherPoints += roundPoints[idx]
							}
						}
						if otherPoints >= gamePoints {
							isWinner = false
							break
						}
					}
				}
				if isWinner {
					totalWins++
				}
			}
		}

		stats.TotalWins = totalWins
		if totalGames > 0 {
			stats.AveragePoints = float64(totalPoints) / float64(totalGames)
		}

		result = append(result, stats)
	}

	c.JSON(http.StatusOK, result)
}

type CreatePlayerRequest struct {
	Name string `json:"name" binding:"required,min=1,max=100"`
}

func (a *App) createPlayer(c *gin.Context) {
	var req CreatePlayerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	player := models.Player{Name: strings.TrimSpace(req.Name)}
	if err := a.DB.Create(&player).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, player)
}

type UpdatePlayerRequest struct {
	Name string `json:"name" binding:"required,min=1,max=100"`
}

func (a *App) updatePlayer(c *gin.Context) {
	var req UpdatePlayerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	var player models.Player
	if err := a.DB.First(&player, c.Param("id")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}
	player.Name = strings.TrimSpace(req.Name)
	if err := a.DB.Save(&player).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, player)
}

func (a *App) deletePlayer(c *gin.Context) {
	// Block delete if player appears in any game
	id := c.Param("id")
	like := "," + id + ","
	var count int64
	if err := a.DB.Model(&models.PochaGame{}).
		Where("players_csv LIKE ?", "%"+like+"%").Count(&count).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if count > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "player is used in one or more games"})
		return
	}
	if err := a.DB.Delete(&models.Player{}, id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

// Games
type CreateGameRequest struct {
	PlayerIDs     []uint  `json:"player_ids" binding:"required,min=4,max=6"`
	Points        [][]int `json:"points" binding:"required"` // rows = rounds, cols = up to 6
	Predictions   [][]int `json:"predictions"`               // bazas pedidas por ronda
	Tricks        [][]int `json:"tricks"`                    // bazas ganadas por ronda
	FinalPosition []int   `json:"final_position"`            // order of finish by player index
}

type GameResponse struct {
	models.PochaGame
	PlayerIDs     []uint `json:"player_ids"`
	FinalPosition []int  `json:"final_position"`
	// Predictions and Tricks are already in PochaGame model
}

func normalizePoints(points [][]int) models.JSONIntMatrix {
	// Ensure each row has exactly 6 columns by padding/trimming with zeros
	const maxPlayers = 6
	out := make(models.JSONIntMatrix, len(points))
	for i, row := range points {
		fixed := make([]int, maxPlayers)
		for j := 0; j < maxPlayers && j < len(row); j++ {
			fixed[j] = row[j]
		}
		out[i] = fixed
	}
	return out
}

func sanitizeFinalPositions(finalPos []int, numPlayers int) []int {
	if len(finalPos) == 0 {
		return finalPos
	}
	// Accept 1-based or 0-based indices; convert to 0-based if any value > numPlayers-1
	needsDecrement := false
	for _, v := range finalPos {
		if v > numPlayers-1 {
			needsDecrement = true
			break
		}
	}
	if needsDecrement {
		out := make([]int, len(finalPos))
		for i, v := range finalPos {
			out[i] = v - 1
		}
		return out
	}
	return finalPos
}

func (a *App) createGame(c *gin.Context) {
	var req CreateGameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	numPlayers := len(req.PlayerIDs)
	if numPlayers < 4 || numPlayers > 6 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "num players must be between 4 and 6"})
		return
	}

	points := normalizePoints(req.Points)
	finalPos := sanitizeFinalPositions(req.FinalPosition, numPlayers)

	// Normalize predictions and tricks if provided
	predictions := models.JSONIntMatrix{}
	tricks := models.JSONIntMatrix{}
	if req.Predictions != nil {
		predictions = normalizePoints(req.Predictions)
	}
	if req.Tricks != nil {
		tricks = normalizePoints(req.Tricks)
	}

	game := models.PochaGame{
		NumPlayers:  numPlayers,
		PlayersCSV:  "," + util.UIntSliceToCSV(req.PlayerIDs) + ",", // guard commas for querying
		Points:      points,
		Predictions: predictions,
		Tricks:      tricks,
		FinalPosCSV: "," + util.IntSliceToCSV(finalPos) + ",",
	}

	// Determine winner if final positions given
	if len(finalPos) >= 1 && finalPos[0] >= 0 && finalPos[0] < numPlayers {
		winner := req.PlayerIDs[finalPos[0]]
		game.WinnerPlayerID = &winner
	}

	if err := a.DB.Create(&game).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := services.RecomputeStatsForMany(a.DB, req.PlayerIDs); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	resp := GameResponse{PochaGame: game, PlayerIDs: req.PlayerIDs, FinalPosition: finalPos}
	c.JSON(http.StatusCreated, resp)
}

func (a *App) listGames(c *gin.Context) {
	var games []models.PochaGame
	if err := a.DB.Order("id desc").Find(&games).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	out := make([]GameResponse, len(games))
	for i, g := range games {
		out[i] = GameResponse{
			PochaGame:     g,
			PlayerIDs:     util.CSVToUIntSlice(strings.Trim(g.PlayersCSV, ",")),
			FinalPosition: util.CSVToIntSlice(strings.Trim(g.FinalPosCSV, ",")),
		}
	}
	c.JSON(http.StatusOK, out)
}

func (a *App) getGame(c *gin.Context) {
	var g models.PochaGame
	if err := a.DB.First(&g, c.Param("id")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}
	resp := GameResponse{
		PochaGame:     g,
		PlayerIDs:     util.CSVToUIntSlice(strings.Trim(g.PlayersCSV, ",")),
		FinalPosition: util.CSVToIntSlice(strings.Trim(g.FinalPosCSV, ",")),
	}
	c.JSON(http.StatusOK, resp)
}

type UpdateGameRequest struct {
	Points        [][]int `json:"points"`
	Predictions   [][]int `json:"predictions"`
	Tricks        [][]int `json:"tricks"`
	FinalPosition []int   `json:"final_position"`
	LobbyID       *uint   `json:"lobby_id"`
}

func (a *App) updateGame(c *gin.Context) {
	var game models.PochaGame
	if err := a.DB.First(&game, c.Param("id")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}
	var req UpdateGameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Points != nil {
		game.Points = normalizePoints(req.Points)
	}
	if req.Predictions != nil {
		game.Predictions = normalizePoints(req.Predictions)
	}
	if req.Tricks != nil {
		game.Tricks = normalizePoints(req.Tricks)
	}
	if req.FinalPosition != nil {
		numPlayers := len(util.CSVToUIntSlice(strings.Trim(game.PlayersCSV, ",")))
		finalPos := sanitizeFinalPositions(req.FinalPosition, numPlayers)
		game.FinalPosCSV = "," + util.IntSliceToCSV(finalPos) + ","
		if len(finalPos) >= 1 && finalPos[0] >= 0 && finalPos[0] < numPlayers {
			ids := util.CSVToUIntSlice(strings.Trim(game.PlayersCSV, ","))
			winner := ids[finalPos[0]]
			game.WinnerPlayerID = &winner
		} else {
			game.WinnerPlayerID = nil
		}
	}
	// Update lobby_id if provided
	if req.LobbyID != nil {
		game.LobbyID = req.LobbyID
	}
	if err := a.DB.Save(&game).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// Recompute stats for involved players
	ids := util.CSVToUIntSlice(strings.Trim(game.PlayersCSV, ","))
	if err := services.RecomputeStatsForMany(a.DB, ids); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	resp := GameResponse{PochaGame: game, PlayerIDs: ids, FinalPosition: util.CSVToIntSlice(strings.Trim(game.FinalPosCSV, ","))}
	c.JSON(http.StatusOK, resp)
}

func (a *App) deleteGame(c *gin.Context) {
	var game models.PochaGame
	if err := a.DB.First(&game, c.Param("id")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}
	ids := util.CSVToUIntSlice(strings.Trim(game.PlayersCSV, ","))
	if err := a.DB.Delete(&game).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if err := services.RecomputeStatsForMany(a.DB, ids); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

// Lobbies
type CreateLobbyRequest struct {
	Name      string `json:"name" binding:"required,min=1,max=100"`
	PlayerIDs []uint `json:"player_ids"`
}

type LobbyResponse struct {
	models.Lobby
	PlayerIDs []uint `json:"player_ids"`
}

func (a *App) listLobbies(c *gin.Context) {
	search := c.Query("search")
	var lobbies []models.Lobby
	query := a.DB.Order("id desc")
	if search != "" {
		query = query.Where("name LIKE ?", "%"+search+"%")
	}
	if err := query.Find(&lobbies).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	out := make([]LobbyResponse, len(lobbies))
	for i, l := range lobbies {
		out[i] = LobbyResponse{
			Lobby:     l,
			PlayerIDs: util.CSVToUIntSlice(strings.Trim(l.PlayersCSV, ",")),
		}
	}
	c.JSON(http.StatusOK, out)
}

func (a *App) getLobby(c *gin.Context) {
	var lobby models.Lobby
	if err := a.DB.First(&lobby, c.Param("id")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}
	resp := LobbyResponse{
		Lobby:     lobby,
		PlayerIDs: util.CSVToUIntSlice(strings.Trim(lobby.PlayersCSV, ",")),
	}
	c.JSON(http.StatusOK, resp)
}

func (a *App) createLobby(c *gin.Context) {
	var req CreateLobbyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	lobby := models.Lobby{
		Name:       strings.TrimSpace(req.Name),
		PlayersCSV: "," + util.UIntSliceToCSV(req.PlayerIDs) + ",",
	}
	if err := a.DB.Create(&lobby).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	resp := LobbyResponse{Lobby: lobby, PlayerIDs: req.PlayerIDs}
	c.JSON(http.StatusCreated, resp)
}

type UpdateLobbyRequest struct {
	Name      string `json:"name"`
	PlayerIDs []uint `json:"player_ids"`
}

func (a *App) updateLobby(c *gin.Context) {
	var lobby models.Lobby
	if err := a.DB.First(&lobby, c.Param("id")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}
	var req UpdateLobbyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Name != "" {
		lobby.Name = strings.TrimSpace(req.Name)
	}
	if req.PlayerIDs != nil {
		lobby.PlayersCSV = "," + util.UIntSliceToCSV(req.PlayerIDs) + ","
	}
	if err := a.DB.Save(&lobby).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	resp := LobbyResponse{
		Lobby:     lobby,
		PlayerIDs: util.CSVToUIntSlice(strings.Trim(lobby.PlayersCSV, ",")),
	}
	c.JSON(http.StatusOK, resp)
}

func (a *App) deleteLobby(c *gin.Context) {
	if err := a.DB.Delete(&models.Lobby{}, c.Param("id")).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}
