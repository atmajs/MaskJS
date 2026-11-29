export const dom_NODE = 1 as const;
export const dom_TEXTNODE = 2 as const;
export const dom_FRAGMENT = 3 as const;
export const dom_COMPONENT = 4 as const;
export const dom_CONTROLLER = 9 as const;
export const dom_SET = 10 as const;
export const dom_STATEMENT = 15 as const;
export const dom_DECORATOR = 16 as const;
export const dom_COMMENT = 17 as const;


export type TDomNodeType = typeof dom_NODE
    | typeof dom_TEXTNODE
    | typeof dom_FRAGMENT
    | typeof dom_COMPONENT
    | typeof dom_CONTROLLER
    | typeof dom_SET
    | typeof dom_STATEMENT
    | typeof dom_DECORATOR
    | typeof dom_COMMENT
    ;


export interface INode<TType extends TDomNodeType = TDomNodeType>{
    tagName?: string

    type: TDomNodeType


    expression?: string

    attr?: Record<string, any>
    props?: Record<string, any>

    __single?: boolean

    nextSibling?: INode
    parent: INode
    sourceIndex: number

    nodes?: INode[]

    attributes?: { name, value, type, pos }[]


    stringify? (stream);
    appendChild? (el: INode): void;
}
export abstract class ANode implements INode  {
    tagName?: string;
    type: TDomNodeType;
    expression?: string;
    attr?: Record<string, any>;
    props?: Record<string, any>;
    __single?: boolean;
    nextSibling?: INode<TDomNodeType>;
    parent: INode<TDomNodeType>;
    sourceIndex: number;
    nodes?: INode<TDomNodeType>[];
}

export interface IContainerNode<TType extends TDomNodeType = TDomNodeType> extends INode<TDomNodeType> {

}

export interface IDomNode extends IContainerNode<typeof dom_NODE> {
    tagName: string
    decorators: any
}


export interface IDomFragment extends IContainerNode<typeof dom_FRAGMENT> {
    syntax?: 'mask' | 'html'

    source: string
    filename: string
}
