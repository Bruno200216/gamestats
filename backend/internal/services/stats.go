package services

import (
	"fmt"

	"gorm.io/gorm"

	"gamestats/internal/models"
)

// RecomputePlayerStats recalculates TotalGames and WinRatePct from PochaGame records.
func RecomputePlayerStats(db *gorm.DB, playerID uint) error {
	var totalGames int64
	// Use LIKE with comma guards to avoid partial matches (e.g., 1 vs 11)
	likePattern := fmt.Sprintf("%%,%d,%%", playerID)
	if err := db.Model(&models.PochaGame{}).
		Where("players_csv LIKE ?", likePattern).
		Count(&totalGames).Error; err != nil {
		return err
	}

	var wins int64
	if err := db.Model(&models.PochaGame{}).
		Where("winner_player_id = ?", playerID).
		Count(&wins).Error; err != nil {
		return err
	}

	winRate := 0.0
	if totalGames > 0 {
		winRate = float64(wins) / float64(totalGames) * 100.0
	}

	return db.Model(&models.Player{}).
		Where("id = ?", playerID).
		Updates(map[string]any{
			"total_games":  int(totalGames),
			"win_rate_pct": winRate,
		}).Error
}

// RecomputeStatsForMany updates stats for all given player IDs.
func RecomputeStatsForMany(db *gorm.DB, playerIDs []uint) error {
	for _, pid := range playerIDs {
		if err := RecomputePlayerStats(db, pid); err != nil {
			return err
		}
	}
	return nil
}
