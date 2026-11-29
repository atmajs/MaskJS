import { cursor_skipWhitespace, cursor_quoteEnd, cursor_goToWhitespace, cursor_groupEnd } from '@core/parser/cursor';

export function parser_parseAttr (str: string, start: number, end: number): Record<string, string> {
    let attr = {};
    let i = start;
    let key: string;
    let c: number;
    while (i < end) {
        i = cursor_skipWhitespace(str, i, end);
        if (i === end) {
            break;
        }
        start = i;
        for (; i < end; i++) {
            c = str.charCodeAt(i);
            if (c === 61 || c < 33) break;
        }

        key = str.substring(start, i);

        i = cursor_skipWhitespace(str, i, end);
        if (i === end) {
            attr[key] = key;
            break;
        }
        if (str.charCodeAt(i) !== 61 /*=*/ ) {
            attr[key] = key;
            continue;
        }

        i = start = cursor_skipWhitespace(str, i + 1, end);
        c = str.charCodeAt(i);
        if (c === 34 || c === 39) {
            // "|'
            i = cursor_quoteEnd(str, i + 1, end, c === 39 ? "'" : '"');

            attr[key] = str.substring(start + 1, i);
            i++;
            continue;
        }
        i = cursor_goToWhitespace(str, i, end);
        attr[key] = str.substring(start, i);
    }
    return attr;
};

export function parser_parseAttrObject (str: string, i: number, imax: number, attr: Record<string, string>): number {
    const state_KEY = 1;
    const state_VAL = 2;
    const state_END = 3;
    let state = state_KEY;
    let token: string;
    let index: number;
    let key: string;
    let c: number;

    outer: while (i < imax) {
        i = cursor_skipWhitespace(str, i, imax);
        if (i === imax)
            break;

        index = i;
        c = str.charCodeAt(i);
        switch (c) {
            case 61 /* = */ :
                i++;
                state = state_VAL;
                continue outer;
            case 123:
            case 59:
            case 62:
            case 47:
                // {;>/
                state = state_END;
                break;
            case 40:
                //()
                i = cursor_groupEnd(str, ++index, imax, 40, 41);
                if (key != null) {
                    attr[key] = key;
                }
                key = 'expression';
                token = str.substring(index, i);
                i++;
                state = state_VAL;
                break;
            case 39:
            case 34:
                //'"
                i = cursor_quoteEnd(str, ++index, imax, c === 39 ? "'" : '"');
                token = str.substring(index, i);
                i++;
                break;
            default:
                i++;
                for (; i < imax; i++) {
                    c = str.charCodeAt(i);
                    if (c < 33 || c === 61 || c === 123 || c === 59 || c === 62 || c === 47) {
                        // ={;>/
                        break;
                    }
                }
                token = str.substring(index, i);
                break;
        }

        if (state === state_VAL) {
            attr[key] = token;
            state = state_KEY;
            key = null;
            continue;
        }
        if (key != null) {
            attr[key] = key;
            key = null;
        }
        if (state === state_END) {
            break;
        }
        key = token;
    }
    return i;
};
