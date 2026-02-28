package models

import (
	"database/sql/driver"
	"encoding/json"
	"fmt"
	"time"
)

// JSONIntMatrix stores a variable-size matrix of integers as JSON in SQLite.
// Intended to store per-round per-player points for a Pocha game.
type JSONIntMatrix [][]int

// Value implements driver.Valuer
func (m JSONIntMatrix) Value() (driver.Value, error) {
	b, err := json.Marshal(m)
	if err != nil {
		return nil, err
	}
	return string(b), nil
}

// Scan implements sql.Scanner
func (m *JSONIntMatrix) Scan(src any) error {
	switch v := src.(type) {
	case []byte:
		return json.Unmarshal(v, m)
	case string:
		return json.Unmarshal([]byte(v), m)
	case nil:
		*m = JSONIntMatrix{}
		return nil
	default:
		return fmt.Errorf("unsupported type %T for JSONIntMatrix", src)
	}
}

// Player represents a person participating in Pocha games.
// total_games and win_rate are derived but stored for fast listing.
type Player struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	Name       string    `gorm:"uniqueIndex;size:100;not null" json:"name"`
	TotalGames int       `gorm:"default:0;not null" json:"total_games"`
	WinRatePct float64   `gorm:"default:0;not null" json:"win_rate_pct"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

// PochaGame stores a single match of La Pocha.
// Points: matrix [numRounds][maxPlayers=6] with zeros for unused seats if <6 players.
// Predictions: matrix [numRounds][maxPlayers=6] with predicted tricks per round.
// Tricks: matrix [numRounds][maxPlayers=6] with actual tricks won per round.
// FinalPosition: index of players from best(1) to worst(n). Optional.
type PochaGame struct {
	ID             uint          `gorm:"primaryKey" json:"id"`
	NumPlayers     int           `gorm:"not null;check:num_players >= 4 AND num_players <= 6" json:"num_players"`
	PlayerIDs      []uint        `gorm:"-" json:"player_ids"`        // provided on create; not persisted directly
	PlayersCSV     string        `gorm:"size:255;not null" json:"-"` // persisted as comma-separated IDs for simplicity
	Points         JSONIntMatrix `gorm:"type:json" json:"points"`
	Predictions    JSONIntMatrix `gorm:"type:json" json:"predictions"` // bazas pedidas por ronda
	Tricks         JSONIntMatrix `gorm:"type:json" json:"tricks"`      // bazas ganadas por ronda
	FinalPosition  []int         `gorm:"-" json:"final_position"`      // provided on create; not persisted directly
	FinalPosCSV    string        `gorm:"size:255;not null" json:"-"`
	WinnerPlayerID *uint         `json:"winner_player_id"`
	LobbyID        *uint         `gorm:"index" json:"lobby_id"` // optional: link to lobby
	CreatedAt      time.Time     `json:"created_at"`
	UpdatedAt      time.Time     `json:"updated_at"`
}

// Lobby represents a game lobby where players gather before starting games.
// Can track multiple PochaGames played by this group.
type Lobby struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	Name       string    `gorm:"size:100;not null" json:"name"`
	PlayerIDs  []uint    `gorm:"-" json:"player_ids"`        // provided on create/update; not persisted directly
	PlayersCSV string    `gorm:"size:500;not null" json:"-"` // persisted as comma-separated IDs
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}
