import {
    cursor_skipWhitespace,
    cursor_tokenEnd,
    cursor_groupEnd,
    cursor_quoteEnd
} from "../cursor";

import { _consume } from "./consume";
import { class_create } from "@utils/class";

interface LexerOptions {
    positions?: boolean;
}

interface LexerResult {
    [key: string]: any;
    attributes?: { type: string; name: string; value: any; pos: number }[];
}

interface Token {
    name: string;
    optional: boolean;
    token: string;
    consume(str: string, i: number, imax: number, out?: LexerResult, options?: LexerOptions): number;
}

interface TokenState extends Token {
    setter?: (out: LexerResult, value: string, pos: number, options?: LexerOptions) => void;
    consumeAll?: Token["consume"];
    consumeGroup?: Token["consume"];
    rgx?: RegExp;
    fn?: (c: number) => boolean;
    tokens?: Token[];
    groups?: Token[];
    length?: number;
    delim?: Token;
    before?: Token;
    after?: Token;
}

interface FlagsState extends Token {
    flags: Record<string, [number, number]>;
}

export const token_Whitespace = create("Whitespace", {
    constructor: function (this: TokenState, optional: boolean) {
        this.optional = optional;
    },
    consume: cursor_skipWhitespace,
});

// To match the string and continue, otherwise stops current consumer
// foo
export const token_Const = create("Const", {
    constructor: function (this: TokenState, str: string) {
        this.token = str;
    },
    consume (this: TokenState, str: string, i: number, imax: number) {
        var end = i + this.token.length;
        str = str.substring(i, end);
        return str === this.token ? end : i;
    },
});
// consume string (JS syntax) to the variable
// $foo
export const token_Var = create("Var", {
    constructor: function (this: TokenState, name: string) {
        this.token = name;
    },
    setter (this: TokenState, out: LexerResult, value: string, pos: number, options?: LexerOptions) {
        out[this.token] = value;
        if (options?.positions === true) {
            out.attributes ??= [];
            out.attributes.push({
                type: "var",
                name: this.token,
                value: value,
                pos: pos
            });
        }
    },
    consume (this: TokenState, str: string, i: number, imax: number, out: LexerResult, options?: LexerOptions) {
        var end = cursor_tokenEnd(str, i, imax);
        if (end === i) return i;

        this.setter(out, str.substring(i, end), i, options);
        return end;
    },
});
/* consume string to the variable
 * - by Regexp
 *     $$foo(\w+)
 * - rest of the string
 *     $$foo(*)
 * - inside a group of chars `()` `[]` `""` `''`, etc
 *     $$foo(*())
 */
export const token_ExtendedVar = create("ExtendedVar", {
    constructor: function (this: TokenState, name: string, rgx: string) {
        this.token = rgx;
        this.name = name;

        if (rgx.charCodeAt(0) === 42) {
            // *
            if (rgx === "*") {
                this.consume = this.consumeAll;
                return;
            }
            if (rgx.length === 3) {
                this.consume = this.consumeGroup;
                return;
            }
            throw Error("`*` consumer expected group chars to parse");
        }
        this.rgx = new RegExp(rgx, "g");
    },
    setter (this: TokenState, out: LexerResult, value: string, pos: number, options?: LexerOptions) {
        out[this.name] = value;
        if (options?.positions === true) {
            out.attributes ??= [];
            out.attributes.push({
                type: "extendedVar",
                name: this.name,
                value: value,
                pos: pos
            });
        }
    },
    consumeAll (this: TokenState, str: string, i: number, imax: number, out: LexerResult, options?: LexerOptions) {
        this.setter(out, str.substring(i), i, options);
        return imax;
    },
    consumeGroup (this: TokenState, str: string, i: number, imax: number, out: LexerResult, options?: LexerOptions) {
        var start = this.token.charCodeAt(1),
            end = this.token.charCodeAt(2);
        if (str.charCodeAt(i) !== start) {
            return token_Var.prototype.consume.call(this, str, i, imax, out, options);
        }

        var end: number = cursor_groupEnd(str, ++i, imax, start, end);
        if (end === i) return i;

        this.setter(out, str.substring(i, end), i, options);
        return end + 1;
    },
    consume (this: TokenState, str: string, i: number, imax: number, out: LexerResult, options?: LexerOptions) {
        this.rgx.lastIndex = i;
        // @TODO: use sticky
        var match = this.rgx.exec(str);
        if (match == null || match.index !== i) return i;

        var x = match[0];
        this.setter(out, x, match.index, options);
        return i + x.length;
    },
});

// Consume string with custom Stop/Continue Function to the variable
export const token_CustomVar = create("CustomVar", {
    constructor: function (this: TokenState, name: string, consumer: string) {
        this.fn = Consumers[consumer];
        this.token = name;
        this.name = name;
    },
    setter (this: TokenState, out: LexerResult, value: string, pos: number, options?: LexerOptions) {
        out[this.name] = value;
        if (options?.positions === true) {
            out.attributes ??= [];
            out.attributes.push({
                type: "customVar",
                name: this.name,
                value: value,
                pos: pos
            });
        }
    },
    consume (this: TokenState, str: string, i: number, imax: number, out: LexerResult, options?: LexerOptions) {
        var start = i;
        for (; i < imax; i++) {
            if (this.fn(str.charCodeAt(i)) === false) {
                break;
            }
        }
        if (i === start) {
            return i;
        }
        this.setter(out, str.substring(start, i), start, options);
        return i;
    },
});

var Consumers = {
    accessor (c: number) {
        if (Consumers.token(c) === true) return true;

        if (c === 58 || c === 46) {
            // : .
            return true;
        }
        return false;
    },
    token (c: number) {
        if (c === 36 || c === 95) {
            // $ _
            return true;
        }
        if (
            (48 <= c && c <= 57) || // 0-9
            (65 <= c && c <= 90) || // A-Z
            (97 <= c && c <= 122)
        ) {
            // a-z
            return true;
        }
        return false;
    },
};

// Consume string with custom Stop/Continue Function to the variable
export const token_CustomParser = create("CustomParser", {
    constructor: function (this: TokenState, name: string, param: string) {
        return new Parsers[name](param);
    },
});

var Parsers = {
    flags: class_create({
        name: "Flags",
        token: "",
        // Index Map { key: Array<Min,Max> }
        flags: null as Record<string, [number, number]>,
        optional: true,
        constructor: function (this: FlagsState, param: string, isOptional?: boolean) {
            this.optional = isOptional;
            this.flags = {};
            var parts = param.replace(/\s+/g, "").split(";"),
                imax = parts.length,
                i = -1;
            while (++i < imax) {
                var flag = parts[i],
                    index = flag.indexOf(":"),
                    name = flag.substring(0, index),
                    opts = flag.substring(index + 1);

                var token = "|" + opts + "|";
                var l = this.token.length;
                this.flags[name] = [l, l + token.length];
                this.token += token;
            }
        },
        consume (this: FlagsState, str: string, i_: number, imax: number, out: LexerResult) {
            var hasFlag = false;
            var i = i_;
            while (i < imax) {
                i = cursor_skipWhitespace(str, i, imax);
                var end = cursor_tokenEnd(str, i, imax);
                if (end === i) {
                    break;
                }
                var token = str.substring(i, end);
                var idx = this.token.indexOf("|" + token + "|") + 1;
                if (idx === 0) {
                    break;
                }
                for (var key in this.flags) {
                    var range = this.flags[key];
                    var min = range[0];
                    if (min > idx) continue;
                    var max = range[1];
                    if (max < idx) continue;

                    out[key] = token;
                    hasFlag = true;
                    break;
                }
                i = end;
            }
            return hasFlag ? i : i_;
        },
    }),
};

export const token_String = create("String", {
    constructor: function (this: TokenState, tokens: Token[]) {
        this.tokens = tokens;
    },
    consume (this: TokenState, str: string, i: number, imax: number, out: LexerResult) {
        var c = str.charCodeAt(i);
        if (c !== 34 && c !== 39) return i;

        var end = cursor_quoteEnd(str, i + 1, imax, c === 34 ? '"' : "'");
        if (this.tokens.length === 1) {
            var $var = this.tokens[0];
            out[$var.token] = str.substring(i + 1, end);
        } else {
            throw Error("Not implemented");
        }
        return ++end;
    },
});
export const token_Array = create("Array", {
    constructor: function (this: TokenState, name: string, tokens: Token[], delim: Token, optional: boolean) {
        this.token = name;
        this.delim = delim;
        this.tokens = tokens;
        this.optional = optional;
    },
    consume (this: TokenState, str: string, i: number, imax: number, out: LexerResult, options?: LexerOptions) {
        var obj: LexerResult, end: number, arr: LexerResult[];
        var start = i;
        while (true) {
            obj = {};
            end = _consume(this.tokens, str, i, imax, obj, this.optional, options);

            if (i === end) {
                if (arr == null) return i;
                throw Error("Next item expected");
            }
            if (arr == null) arr = [];
            arr.push(obj);
            i = end;

            end = this.delim.consume(str, i, imax);
            if (i === end) break;
            i = end;
        }
        out[this.token] = arr;
        if (options?.positions === true) {
            out.attributes ??= [];


            out.attributes.push({
                type: "array",
                name: this.token,
                value: arr?.map(x => x.attributes).flat() ?? [],
                pos: start
            });
        }
        return i;
    },
});
export const token_Punctuation = create("Punc", {
    constructor: function (this: TokenState, str: string) {
        this.before = new token_Whitespace(true);
        this.delim = new token_Const(str);
        this.after = new token_Whitespace(true);
        this.token = str;
    },
    consume (this: TokenState, str: string, i: number, imax: number) {
        var start = this.before.consume(str, i, imax);
        var end = this.delim.consume(str, start, imax);
        if (start === end) {
            return i;
        }
        return this.after.consume(str, end, imax);
    },
});
export const token_Group = create("Group", {
    constructor: function (this: TokenState, tokens: Token[], optional: boolean) {
        this.optional = optional;
        this.tokens = tokens;
    },
    consume (this: TokenState, str: string, i: number, imax: number, out: LexerResult, options?: LexerOptions) {
        var start = cursor_skipWhitespace(str, i, imax);
        var end: number = _consume(this.tokens, str, start, imax, out, this.optional, options);
        return start === end ? i : end;
    },
});
export const token_OrGroup = create("OrGroup", {
    constructor: function (this: TokenState, groups: Token[]) {
        (this.groups = groups), (this.length = groups.length);
    },
    consume (this: TokenState, str: string, i: number, imax: number, out: LexerResult) {
        var start = i,
            j = 0;
        for (; j < this.length; j++) {
            i = this.groups[j].consume(str, i, imax, out);
            if (i !== start) return i;
        }
        return i;
    },
});


function create<T extends { constructor: Function }>(name: string, Proto: T & Partial<Token>) {
    var Ctor = Proto.constructor;
    Proto.name = name;
    Proto.optional = false;
    Proto.token = null;
    Ctor.prototype = Proto;
    return Ctor as unknown as { new (...args: any[]): T & TokenState; prototype: T & TokenState };
}
