import { _decorator } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { ScrollViewCmpt } from '../../base/scrollViewCmpt';
import { PathMap } from '../../definitions/pathMap';
import { Tasks, DailyTaskState } from '../../core/taskManager';
const { ccclass } = _decorator;

type TaskListItem = DailyTaskState & { kind: 'task' };

@ccclass('rankCmpt')
export class RankCmpt extends BaseViewCmpt {
    private listView: ScrollViewCmpt = null;

    onLoad() {
        super.onLoad();
        this.listView = this.viewList.get(PathMap.rank.scroll).getComponent(ScrollViewCmpt);
        this.refreshTasks();
        try { App.event.on('Task.Updated', this.refreshTasks, this); } catch {}
    }

    onEnable() { this.refreshTasks(); }

    onDestroy() { try { App.event.off('Task.Updated', this); } catch {} }

    refreshTasks() {
        const tasks = Tasks.getTasks().map(t => ({ ...t, kind: 'task' as const }));
        this.listView?.initData({ list: tasks, target: this });
        this.listView?.scrollToTop(0.2);
    }
}
