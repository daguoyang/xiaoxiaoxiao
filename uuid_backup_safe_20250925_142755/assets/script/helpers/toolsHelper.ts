import { js, Node, Sprite, sys } from "cc";
import { App } from "../core/app";
import { StorageHelper, StorageHelperKey } from "./storageHelper";

class ToolsHelperCompat {
    /** 数组内随机一个 */
    arrayRandomItem<T>(arr: T[]): T {
        if (!Array.isArray(arr)) return arr;
        const idx = Math.floor(Math.random() * arr.length);
        return arr[idx];
    }

    /** 获取随机字符 */
    getRandomCode() {
        const rnd = ToolsHelper.getRandom(0, 10);
        const ranges = [[97, 122], [65, 90], [48, 57]];
        const rangeIdx = rnd < 3 ? 0 : (rnd < 6 ? 1 : 2);
        const [min, max] = ranges[rangeIdx];
        return String.fromCodePoint(ToolsHelper.getRandom(min, max));
    }

    weightedRandom<T>(wts: number[], vals: T[]): T | null {
        const total = wts.reduce((acc, w) => acc + w, 0);
        const target = Math.random() * total;
        let accum = 0;
        const result = vals.find((_, i) => {
            accum += wts[i];
            return target <= accum;
        });
        return result ?? null;
    }

    /**
     * 根据金额获取对应的筹码金额集合
     * @param money 金额
     * @param chipsRange 筹码金额范围
     * @returns 
     */
    getChipsByMoney(amt: number, denominations: number[]) {
        const result: number[] = [];
        let remaining = amt;

        for (let i = denominations.length - 1; i >= 0; i--) {
            const denom = denominations[i];
            if (denom > remaining) continue;

            const qty = Math.floor(remaining / denom);
            if (qty > 0) {
                result.push(...Array(qty).fill(denom));
                remaining %= denom;
                if (remaining === 0) break;
            }
        }
        return result;
    }

    getRandom(min: number, max: number, isClosed = true) {
        const range = isClosed ? (max - min + 1) : (max - min);
        return Math.floor(Math.random() * range + min);
    }

    getRandf(lower: number, upper: number): number {
        const r = Math.random();
        const s = Math.round(Math.random()) ? -1 : 1;
        return (r * s / 2 + 0.5) * (upper - lower) + lower;
    }

    toSecBySeconds(s: number) {
        if (s <= 0) return "00:00:00";
        const hhmm = this.toMinBySeconds(s);
        const ss = Math.floor(s % 60);
        return `${hhmm}:${ss < 10 ? '0' + ss : ss}`;
    }

    toMinBySeconds(sec: number) {
        if (sec <= 0) return "00:00";
        const hr = Math.floor(sec / 3600);
        const mn = Math.floor(sec / 60) % 60;
        const hrStr = hr === 0 ? '00' : (hr < 10 ? `0${hr}` : `${hr}`);
        const mnStr = mn < 10 ? `0${mn}` : `${mn}`;
        return `${hrStr}:${mnStr}`;
    }
    /** 将时间转位时分 00:00*/
    toMinBySeconds2(seconds: number) {
        if (seconds <= 0) return "00:00";

        const m = Math.floor(seconds / 60) % 60;
        const s = Math.floor(seconds % 60);
        const mStr = m < 10 ? `0${m}` : `${m}`;
        const sStr = s < 10 ? `0${s}` : `${s}`;
        return `${mStr}:${sStr}`;
    }

    /** 得到时间的天/时/分/秒 */
    toDayHourBySeconds(total: number): any {
        if (total < 0) return { day: 0, h: 0, m: 0, s: 0 };

        const d = Math.floor(total / 86400);
        const h = Math.floor((total % 86400) / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;

        return { day: d, h, m, s };
    }

    /** 年月日时分秒 */
    toFullTimeData(timestamp: number) {
        const date = new Date(timestamp * 1000);
        return {
            y: date.getFullYear(),
            m1: date.getMonth() + 1,
            d: date.getDate(),
            h: date.getHours(),
            m2: date.getMinutes(),
            s: date.getSeconds(),
        }
    }

    /** 复制Map */
    cloneMap<T, K>(src: Map<T, K>) {
        if (!(src instanceof Map)) return null;
        const dest: Map<T, K> = new Map();
        src.forEach((val, key) => {
            const clonedVal = val instanceof Map ? this.cloneMap(val) : val;
            dest.set(key, clonedVal);
        });
        return dest;
    }

    /** 复制对象 */
    cloneObject<T>(obj: T) {
        return JSON.parse(JSON.stringify(obj));
    }

    /**
     * 金额显示千分位格式化
     * @param num 金额需要除以100转成元
     * @returns 
     */
    moneyToThousands(amount: number): string {
        const val = (amount / 100).toFixed(2);
        const [intPart, decPart] = val.split('.');
        const formatted = intPart.split('').reverse()
            .map((digit, idx) => digit + ((idx + 1) % 3 === 0 && idx + 1 !== intPart.length ? ',' : ''))
            .reverse().join('');
        return `${formatted}.${decPart}`;
    }
    /**
     * 金额显示万分位格式化
     * @param num 金额需要除以10000转成元
     * @returns 
     */
    moneyToMillion(amount: number): string {
        const val = (amount / 10000).toFixed(2);
        const [intPart, decPart] = val.split('.');
        const formatted = intPart.split('').reverse()
            .map((digit, idx) => digit + ((idx + 1) % 3 === 0 && idx + 1 !== intPart.length ? ',' : ''))
            .reverse().join('');
        return `${formatted}.${decPart}`;
    }

    getCurTime() {
        const now = new Date();
        const y = now.getFullYear();
        const mo = now.getMonth() + 1;
        const d = now.getDate();
        const h = now.getHours();
        const mi = now.getMinutes();
        const s = now.getSeconds();
        const moStr = mo < 10 ? `0${mo}` : `${mo}`;
        return `${y}-${moStr}-${d} ${h}:${mi}:${s}:>>`;
    }

    /** 计时器管理 */
    _timerRegistry: Map<number, number[]> = new Map();
    async delayTime(duration: number = 0, compId = 0) {
        if (!this._timerRegistry.has(compId)) {
            this._timerRegistry.set(compId, []);
        }
        const timers = this._timerRegistry.get(compId);
        let timerId;
        await new Promise(resolve => {
            timerId = setTimeout(resolve, duration * 1000);
            timers.push(timerId);
        });
        const pos = timers.indexOf(timerId);
        if (pos !== -1) timers.splice(pos, 1);
    }

    clearDelayTime(compId = 0) {
        if (!this._timerRegistry.has(compId)) return;
        const timers = this._timerRegistry.get(compId);
        timers.forEach(id => clearTimeout(id));
    }

    getUUid(): string {
        return "";
    }

    matchChinese(text: string): boolean {
        return /[\u4E00-\u9FA5\uF900-\uFA2D]/.test(text);
    }

    matchLetterNumber(text: string): string[] {
        return text.match(/[a-zA-Z0-9]*/g);
    }

    matchHtmlElement(html: string): string[] {
        return html.match(/<([^>]+)>/g);
    }

    checkAccountExist(): { account: string, pwd: string } {
        return null;
    }

    matchHtmlContent(content: string) {
        const pattern = /<([a-zA-Z]+)[^>]*>([^<]*)<\/\1>/g;
        return pattern.test(content);
    }


    showClearEditContentBtn(text: string, button: Node) {
        button.active = text.trim() !== "";
    }

    matchClipboardContent(clipboard: string): string {
        return /Nuggets-Share=.*?/.test(clipboard) ? clipboard : "";
    }

    matchNumber(text: string): string[] {
        return text.match(/\d+/g);
    }

    getFullTime(timestamp: number) {
        const dt = this.toFullTimeData(timestamp);
        const pad = (n: number) => n > 9 ? `${n}` : `0${n}`;
        return `${dt.y}/${pad(dt.m1)}/${pad(dt.d)} ${pad(dt.h)}:${pad(dt.m2)}:${pad(dt.s)}`;
    }

    getMoneyByContry(coins: number): string {
        const formatted = ToolsHelper.moneyToThousands(coins);
        const currency = this.getMoneyType();
        return currency + formatted;
    }

    getMoneyType(): string {
        return "R$";
    }

    openUrl(link: string) {
        sys.openURL(link);
    }

    convertRoleName(username: string) {
        const maxLen = 4;
        const visible = username.length > maxLen
            ? username.substring(0, maxLen)
            : username.substring(0, Math.floor(username.length * 0.5));
        return `${visible}***`;
    }
    convertRoleName2(username: string, visibleChars: number = 4) {
        return username.length > visibleChars
            ? username.substring(0, visibleChars) + "***"
            : username;
    }

    reSet2DArray(data) {
        return Array.isArray(data[0]) ? data : [data[0]];
    }

    setNodeGray(target: Node, grayscale: boolean) {
        const sprite = target.getComponent(Sprite);
        if (sprite) sprite.grayscale = grayscale;
        target.children.forEach(child => this.setNodeGray(child, grayscale));
    }

}
export const ToolsHelper = new ToolsHelperCompat();