import { parser_parse } from '@core/parser/mask/parser';


UTest({
    'node'() {
        let div = parser_parse('div.fooClass#barId foo="bar" qux="^~[foo: bux + 1]"', { positions: true });
        has_(div, {
            type: 1,
            sourceIndex: 0,
            tagName: 'div'
        });
        has_(div.attributes[0], { name: 'class', value: 'fooClass', type: 'dot', pos: 4 });
        has_(div.attributes[1], { name: 'id', value: 'barId', type: 'hash', pos: 13 });
        has_(div.attributes[2], { name: 'foo', value: 'bar', type: 'attribute', pos: 19 });
        has_(div.attributes[3], {
            name: 'qux',
            value: [
                '^',
                { prop: null, expr: 'foo: bux + 1', pos: 3 }
            ],
            type: 'attribute',
            pos: 29
        });

    },
    'component'() {
        let def = parser_parse(trim`
            define Foo (user, data) as span extends FooBase, Bar {
                i > '~user.name'

                function onRenderStart (model, ctx) {
                    console.log(model, ctx);
                }
            }
        `, { positions: true });

        has_(def.attributes[0], { type: 'var', name: 'name', value: 'Foo', pos: 7 });
        has_(def.attributes[1], {
            type: 'array', name: 'arguments', value: [
                { name: 'name', value: 'user', pos: 12 },
                { name: 'name', value: 'data', pos: 18 },
            ], pos: 12
        });
        has_(def.attributes[2], { type: 'extendedVar', name: 'as', value: 'span', pos: 27 });
        has_(def.attributes[3], {
            type: 'array', name: 'extends', value: [
                { name: 'compo', value: 'FooBase', pos: 40 },
                { name: 'compo', value: 'Bar', pos: 49 },
            ], pos: 40
        });

        has_(def.nodes[1], {
            tagName: 'function',
            sourceIndex: 81
        });

        has_(def.nodes[1].attributes, [
            { name: 'methodName', value: 'onRenderStart', pos: 90 },
            {
                name: 'args', value: [
                    { name: 'prop', value: 'model', pos: 105 },
                    { name: 'prop', value: 'ctx', pos: 112 }
                ], pos: 105
            },
        ]);

    },
    'import'() {
        let imports = parser_parse(trim`
            import Foo from './Foo';
            import Bar as Bar1 from './Bar.ts';
            import './styles.less';
        `, { positions: true });

        console.dir(imports.nodes[1].attributes, { depth: null });
    }
});

function trim(arr) {
    let [str] = arr;
    let lines = str.split('\n');
    for (let i = 0; i < lines.length; i++) {
        if (lines[i] === '') {
            lines.splice(i, 1);
            i--;
            continue;
        }
        break;
    }
    let pfx = /^[ ]+/.exec(lines[0]);
    return lines.map(x => x.replace(pfx[0], '')).join('\n');
}

// vim: set ft=js:
