import { IDomNode } from '@core/dom/NodeType';
import { parser_parse } from './parser';

export function mask_toJsx (source: string) {
    let ast = parser_parse(source, { positions: true });

    let mapping = {};
    throw new Error(`Mask->JSX not implemented yet`);

}

namespace Jsx {
    export function serialize (node: IDomNode) {

        if (node.tagName === 'imports') {
            let lines = node.nodes.map(node => processImport(node));
        }
    }

    function processImport (node: IDomNode, mapping) {
        let str = 'import ';
    }
}
