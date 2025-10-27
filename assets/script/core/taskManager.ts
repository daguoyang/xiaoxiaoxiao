import { App } from './app';
import { DataStore, DataKey } from '../helpers/dataStore';
import { GlobalFuncHelper } from '../helpers/globalFuncHelper';
import { Bomb } from '../definitions/enumConst';

export type DailyTaskId = 'sign' | 'level3' | 'tool2' | 'share1';

export interface DailyTaskState {
  id: DailyTaskId;
  title: string;
  desc: string;
  reward: string;
  progress: number;
  total: number;
  done: boolean;
  claimed: boolean; // 是否已领取（签到=点击即完成且已领取）
  showButton?: boolean; // for sign-in
}

class TaskKeys {
  static LastReset = 'Task_LastReset';
  static SignDone = 'Task_Sign_Done';
  static SignClaimed = 'Task_Sign_Claimed';
  static LevelCount = 'Task_Level_Count';
  static LevelDone = 'Task_Level_Done';
  static LevelClaimed = 'Task_Level_Claimed';
  static ToolCount = 'Task_Tool_Count';
  static ToolDone = 'Task_Tool_Done';
  static ToolClaimed = 'Task_Tool_Claimed';
  static ShareDone = 'Task_Share_Done';
  static ShareClaimed = 'Task_Share_Claimed';
}

export class DailyTaskManager {
  setup() {
    this.ensureDefaults();
    this.resetIfNewDay();
  }

  ensureDefaults() {
    // Initialize numeric counters if missing
    if (DataStore.getData(TaskKeys.LevelCount) == null) DataStore.setData(TaskKeys.LevelCount, 0);
    if (DataStore.getData(TaskKeys.ToolCount) == null) DataStore.setData(TaskKeys.ToolCount, 0);
    ['SignDone','SignClaimed', 'LevelDone','LevelClaimed', 'ToolDone','ToolClaimed', 'ShareDone','ShareClaimed'].forEach(k => {
      const key = (TaskKeys as any)[k];
      if (DataStore.getData(key) == null) DataStore.setBooleanData(key, false);
    });
  }

  private todayStr(): string {
    const now = new Date();
    // 使用本地日期作为重置边界
    const y = now.getFullYear();
    const m = (now.getMonth() + 1).toString().padStart(2, '0');
    const d = now.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  resetIfNewDay() {
    const last = DataStore.getData(TaskKeys.LastReset, '');
    const today = this.todayStr();
    if (last !== today) {
      DataStore.setData(TaskKeys.LastReset, today);
      DataStore.setBooleanData(TaskKeys.SignDone, false);
      DataStore.setBooleanData(TaskKeys.SignClaimed, false);
      DataStore.setBooleanData(TaskKeys.LevelDone, false);
      DataStore.setBooleanData(TaskKeys.LevelClaimed, false);
      DataStore.setBooleanData(TaskKeys.ToolDone, false);
      DataStore.setBooleanData(TaskKeys.ToolClaimed, false);
      DataStore.setBooleanData(TaskKeys.ShareDone, false);
      DataStore.setBooleanData(TaskKeys.ShareClaimed, false);
      DataStore.setData(TaskKeys.LevelCount, 0);
      DataStore.setData(TaskKeys.ToolCount, 0);
    }
  }

  getTasks(): DailyTaskState[] {
    this.resetIfNewDay();
    const levelCnt = +DataStore.getData(TaskKeys.LevelCount, 0);
    const toolCnt = +DataStore.getData(TaskKeys.ToolCount, 0);
    const signDone = DataStore.getBooleanData(TaskKeys.SignDone, false);
    const signClaimed = DataStore.getBooleanData(TaskKeys.SignClaimed, false);
    const levelDone = DataStore.getBooleanData(TaskKeys.LevelDone, false);
    const levelClaimed = DataStore.getBooleanData(TaskKeys.LevelClaimed, false);
    const toolDone = DataStore.getBooleanData(TaskKeys.ToolDone, false);
    const toolClaimed = DataStore.getBooleanData(TaskKeys.ToolClaimed, false);
    const shareDone = DataStore.getBooleanData(TaskKeys.ShareDone, false);
    const shareClaimed = DataStore.getBooleanData(TaskKeys.ShareClaimed, false);
    return [
      { id: 'sign', title: '每日签到', desc: '金币+200', reward: '+200 金币', progress: signDone ? 1 : 0, total: 1, done: signDone, claimed: signClaimed, showButton: true },
      { id: 'level3', title: '闯关挑战', desc: '完成3关 金币+500', reward: '+500 金币', progress: Math.min(3, levelCnt), total: 3, done: levelDone, claimed: levelClaimed },
      { id: 'tool2', title: '巧用道具', desc: '任意使用2个道具 金币+300', reward: '+300 金币', progress: Math.min(2, toolCnt), total: 2, done: toolDone, claimed: toolClaimed },
      { id: 'share1', title: '分享一下', desc: '道具均+1', reward: '四种道具各+1', progress: shareDone ? 1 : 0, total: 1, done: shareDone, claimed: shareClaimed },
    ];
  }

  signIn(): boolean {
    this.resetIfNewDay();
    if (DataStore.getBooleanData(TaskKeys.SignDone, false)) return false;
    DataStore.setBooleanData(TaskKeys.SignDone, true);
    DataStore.setBooleanData(TaskKeys.SignClaimed, true);
    GlobalFuncHelper.setGold(200);
    App.event.emit('Task.Reward', { id: 'sign', gold: 200 });
    App.event.emit('Game.UpdataGold');
    return true;
  }

  onLevelCompleted() {
    this.resetIfNewDay();
    if (DataStore.getBooleanData(TaskKeys.LevelDone, false)) return;
    const cur = +DataStore.getData(TaskKeys.LevelCount, 0) + 1;
    DataStore.setData(TaskKeys.LevelCount, cur);
    if (cur >= 3) {
      DataStore.setBooleanData(TaskKeys.LevelDone, true);
    }
  }

  onToolUsed() {
    this.resetIfNewDay();
    if (DataStore.getBooleanData(TaskKeys.ToolDone, false)) return;
    const cur = +DataStore.getData(TaskKeys.ToolCount, 0) + 1;
    DataStore.setData(TaskKeys.ToolCount, cur);
    if (cur >= 2) {
      DataStore.setBooleanData(TaskKeys.ToolDone, true);
    }
  }

  onShare() {
    this.resetIfNewDay();
    if (DataStore.getBooleanData(TaskKeys.ShareDone, false)) return;
    DataStore.setBooleanData(TaskKeys.ShareDone, true);
    // 奖励在领取时发放
  }

  claim(taskId: DailyTaskId): boolean {
    this.resetIfNewDay();
    switch (taskId) {
      case 'level3': {
        if (!DataStore.getBooleanData(TaskKeys.LevelDone, false) || DataStore.getBooleanData(TaskKeys.LevelClaimed, false)) return false;
        DataStore.setBooleanData(TaskKeys.LevelClaimed, true);
        GlobalFuncHelper.setGold(500);
        App.event.emit('Task.Reward', { id: 'level3', gold: 500 });
        App.event.emit('Game.UpdataGold');
        return true;
      }
      case 'tool2': {
        if (!DataStore.getBooleanData(TaskKeys.ToolDone, false) || DataStore.getBooleanData(TaskKeys.ToolClaimed, false)) return false;
        DataStore.setBooleanData(TaskKeys.ToolClaimed, true);
        GlobalFuncHelper.setGold(300);
        App.event.emit('Task.Reward', { id: 'tool2', gold: 300 });
        App.event.emit('Game.UpdataGold');
        return true;
      }
      case 'share1': {
        if (!DataStore.getBooleanData(TaskKeys.ShareDone, false) || DataStore.getBooleanData(TaskKeys.ShareClaimed, false)) return false;
        DataStore.setBooleanData(TaskKeys.ShareClaimed, true);
        GlobalFuncHelper.setBomb(Bomb.bomb, 1);
        GlobalFuncHelper.setBomb(Bomb.hor, 1);
        GlobalFuncHelper.setBomb(Bomb.ver, 1);
        GlobalFuncHelper.setBomb(Bomb.allSame, 1);
        App.event.emit('Task.Reward', { id: 'share1', items: 4 });
        App.event.emit('Game.ToolCountRefresh');
        return true;
      }
      case 'sign':
        // 签到通过 signIn 立即领取
        return false;
    }
    return false;
  }
}

export const Tasks = new DailyTaskManager();
