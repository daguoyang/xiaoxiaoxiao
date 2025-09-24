import { js } from "cc";
import { GlobalFuncHelper } from "./globalFuncHelper";


class LogHelperCompat {
    Is_Print_Log = true;

    private _log(prefix: string, color: string, ...args) {
        const serialized = JSON.stringify([...arguments].slice(2));
        const debugMsg = `${prefix}  ${serialized}`;
        GlobalFuncHelper.pushDebugInfo(prefix.includes('err') ? `<color=#ff0000>${debugMsg}</c>` : (prefix.includes('net') ? `<color=#ff00ff>${debugMsg}</c>` : debugMsg));

        if (!LogHelper.Is_Print_Log) return;
        (console.log || print).call(this, `%c%s${serialized}`, `color:${color};`, LogHelperCompat.stack(2));
    }

    printLog(...args) {
        this._log('log:', '#857F7F', ...args);
    }

    printNet(...args) {
        this._log('net:', '#00D1FF', ...args);
    }

    printError(...args) {
        this._log('err:', 'red', ...args);
        console.error("error trace");
    }

    getDateString(): string {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const parts = [
            now.getFullYear(),
            now.getMonth(),
            now.getDay(),
        ];
        const timeParts = [
            pad(now.getHours()),
            pad(now.getMinutes()),
            pad(now.getSeconds()),
        ];
        return `[${parts.join('-')} ${timeParts.join(':')}]`;
    }

    static stack(depth): string {
        const trace = new Error().stack.split("\n").slice(1).map(line => {
            const clean = line.substring(7);
            const tokens = clean.split(" ");
            return tokens.length < 2 ? tokens[0] : { [tokens[0]]: tokens[1] };
        });

        if (depth >= trace.length - 1) return "";

        const frame = trace[depth];
        const identifier = typeof frame === 'string' ? frame : Object.keys(frame)[0];
        const [cls, method] = identifier.split(".");
        return `${cls}->${method}: `;
    }
}

const LogHelper = new LogHelperCompat();
export const PrintLog = LogHelper.printLog.bind(LogHelper);
export const PrintNet = LogHelper.printNet.bind(LogHelper);
export const PrintError = LogHelper.printError.bind(LogHelper);