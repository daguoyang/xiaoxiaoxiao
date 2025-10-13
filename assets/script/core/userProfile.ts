import { BaseSystem } from './baseSystem';
import { DataStore, DataKey } from '../helpers/dataStore';

/**
 * 用户档案 - 全新的用户数据管理系统
 */
export class UserProfile extends BaseSystem {
    private profileData: UserProfileData = new UserProfileData();

    protected async onInitialize(): Promise<void> {
        this.loadProfile();
        console.log('UserProfile system initialized');
    }

    protected async onDestroy(): Promise<void> {
        this.saveProfile();
    }

    /**
     * 加载用户档案
     */
    private loadProfile(): void {
        this.profileData.playerName = DataStore.getData('playerName', 'Player');
        this.profileData.playerIcon = DataStore.getData('playerIcon', '');
        this.profileData.currentLevel = DataStore.getData(DataKey.Level, 1);
        this.profileData.totalScore = DataStore.getData('totalScore', 0);
        this.profileData.highScore = DataStore.getData('highScore', 0);
        this.profileData.coinsCount = DataStore.getData('coinsCount', 0);
        this.profileData.starsCount = DataStore.getData('starsCount', 0);
        
        // 加载物品数量
        this.profileData.powerUps = {
            bomb: DataStore.getData('powerUp_bomb', 0),
            horizontal: DataStore.getData('powerUp_horizontal', 0),
            vertical: DataStore.getData('powerUp_vertical', 0),
            rainbow: DataStore.getData('powerUp_rainbow', 0)
        };

        // 加载设置
        this.profileData.settings = {
            musicEnabled: DataStore.getData('setting_music', true),
            soundEnabled: DataStore.getData('setting_sound', true),
            vibrationEnabled: DataStore.getData('setting_vibration', true)
        };

        // 加载统计数据
        this.profileData.statistics = {
            totalGamesPlayed: DataStore.getData('stat_gamesPlayed', 0),
            totalMovesUsed: DataStore.getData('stat_movesUsed', 0),
            totalItemsMatched: DataStore.getData('stat_itemsMatched', 0),
            averageScore: DataStore.getData('stat_averageScore', 0),
            bestCombo: DataStore.getData('stat_bestCombo', 0)
        };
    }

    /**
     * 保存用户档案
     */
    private saveProfile(): void {
        DataStore.setData('playerName', this.profileData.playerName);
        DataStore.setData('playerIcon', this.profileData.playerIcon);
        DataStore.setData(DataKey.Level, this.profileData.currentLevel);
        DataStore.setData('totalScore', this.profileData.totalScore);
        DataStore.setData('highScore', this.profileData.highScore);
        DataStore.setData('coinsCount', this.profileData.coinsCount);
        DataStore.setData('starsCount', this.profileData.starsCount);

        // 保存物品数量
        DataStore.setData('powerUp_bomb', this.profileData.powerUps.bomb);
        DataStore.setData('powerUp_horizontal', this.profileData.powerUps.horizontal);
        DataStore.setData('powerUp_vertical', this.profileData.powerUps.vertical);
        DataStore.setData('powerUp_rainbow', this.profileData.powerUps.rainbow);

        // 保存设置
        DataStore.setData('setting_music', this.profileData.settings.musicEnabled);
        DataStore.setData('setting_sound', this.profileData.settings.soundEnabled);
        DataStore.setData('setting_vibration', this.profileData.settings.vibrationEnabled);

        // 保存统计数据
        DataStore.setData('stat_gamesPlayed', this.profileData.statistics.totalGamesPlayed);
        DataStore.setData('stat_movesUsed', this.profileData.statistics.totalMovesUsed);
        DataStore.setData('stat_itemsMatched', this.profileData.statistics.totalItemsMatched);
        DataStore.setData('stat_averageScore', this.profileData.statistics.averageScore);
        DataStore.setData('stat_bestCombo', this.profileData.statistics.bestCombo);
    }

    // 玩家信息操作
    getPlayerName(): string { return this.profileData.playerName; }
    setPlayerName(name: string): void {
        this.profileData.playerName = name;
        this.saveProfile();
    }

    getPlayerIcon(): string { return this.profileData.playerIcon; }
    setPlayerIcon(icon: string): void {
        this.profileData.playerIcon = icon;
        this.saveProfile();
    }

    // 关卡进度
    getCurrentLevel(): number { return this.profileData.currentLevel; }
    setCurrentLevel(level: number): void {
        this.profileData.currentLevel = Math.max(1, level);
        this.saveProfile();
    }

    advanceLevel(): void {
        this.profileData.currentLevel++;
        this.saveProfile();
    }

    // 分数管理
    getTotalScore(): number { return this.profileData.totalScore; }
    getHighScore(): number { return this.profileData.highScore; }
    
    addScore(score: number): void {
        this.profileData.totalScore += score;
        if (score > this.profileData.highScore) {
            this.profileData.highScore = score;
        }
        this.saveProfile();
    }

    // 货币管理
    getCoins(): number { return this.profileData.coinsCount; }
    addCoins(amount: number): void {
        this.profileData.coinsCount += amount;
        this.saveProfile();
    }

    spendCoins(amount: number): boolean {
        if (this.profileData.coinsCount >= amount) {
            this.profileData.coinsCount -= amount;
            this.saveProfile();
            return true;
        }
        return false;
    }

    // 星星管理
    getStars(): number { return this.profileData.starsCount; }
    addStars(amount: number): void {
        this.profileData.starsCount += amount;
        this.saveProfile();
    }

    // 道具管理
    getPowerUpCount(type: PowerUpType): number {
        switch (type) {
            case PowerUpType.Bomb: return this.profileData.powerUps.bomb;
            case PowerUpType.Horizontal: return this.profileData.powerUps.horizontal;
            case PowerUpType.Vertical: return this.profileData.powerUps.vertical;
            case PowerUpType.Rainbow: return this.profileData.powerUps.rainbow;
            default: return 0;
        }
    }

    addPowerUp(type: PowerUpType, amount: number = 1): void {
        switch (type) {
            case PowerUpType.Bomb: this.profileData.powerUps.bomb += amount; break;
            case PowerUpType.Horizontal: this.profileData.powerUps.horizontal += amount; break;
            case PowerUpType.Vertical: this.profileData.powerUps.vertical += amount; break;
            case PowerUpType.Rainbow: this.profileData.powerUps.rainbow += amount; break;
        }
        this.saveProfile();
    }

    usePowerUp(type: PowerUpType): boolean {
        const count = this.getPowerUpCount(type);
        if (count > 0) {
            switch (type) {
                case PowerUpType.Bomb: this.profileData.powerUps.bomb--; break;
                case PowerUpType.Horizontal: this.profileData.powerUps.horizontal--; break;
                case PowerUpType.Vertical: this.profileData.powerUps.vertical--; break;
                case PowerUpType.Rainbow: this.profileData.powerUps.rainbow--; break;
            }
            this.saveProfile();
            return true;
        }
        return false;
    }

    // 设置管理
    getSettings(): UserSettings { return { ...this.profileData.settings }; }
    
    setSetting(key: keyof UserSettings, value: boolean): void {
        this.profileData.settings[key] = value;
        this.saveProfile();
    }

    // 统计数据
    getStatistics(): UserStatistics { return { ...this.profileData.statistics }; }
    
    incrementStat(key: keyof UserStatistics, value: number = 1): void {
        this.profileData.statistics[key] += value;
        this.saveProfile();
    }

    // 获取完整档案数据
    getProfileData(): UserProfileData {
        return JSON.parse(JSON.stringify(this.profileData));
    }
}

/**
 * 用户档案数据结构
 */
class UserProfileData {
    playerName: string = 'Player';
    playerIcon: string = '';
    currentLevel: number = 1;
    totalScore: number = 0;
    highScore: number = 0;
    coinsCount: number = 0;
    starsCount: number = 0;
    powerUps: PowerUpInventory = {
        bomb: 0,
        horizontal: 0,
        vertical: 0,
        rainbow: 0
    };
    settings: UserSettings = {
        musicEnabled: true,
        soundEnabled: true,
        vibrationEnabled: true
    };
    statistics: UserStatistics = {
        totalGamesPlayed: 0,
        totalMovesUsed: 0,
        totalItemsMatched: 0,
        averageScore: 0,
        bestCombo: 0
    };
}

export interface PowerUpInventory {
    bomb: number;
    horizontal: number;
    vertical: number;
    rainbow: number;
}

export interface UserSettings {
    musicEnabled: boolean;
    soundEnabled: boolean;
    vibrationEnabled: boolean;
}

export interface UserStatistics {
    totalGamesPlayed: number;
    totalMovesUsed: number;
    totalItemsMatched: number;
    averageScore: number;
    bestCombo: number;
}

export enum PowerUpType {
    Bomb = 'bomb',
    Horizontal = 'horizontal',
    Vertical = 'vertical',
    Rainbow = 'rainbow'
}
