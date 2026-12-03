# Markup, models, and bindings

## The small syntax surface to learn first

```mask
section.user-panel {
    h1 > '~[title]'
    input type='text' placeholder='Find a user';
    ul {
        for (user of users) {
            li > '~[user.name]'
        }
    }
}
```

- A tag introduces an element or registered component.
- `#id` and `.class` provide attribute shorthand. `.panel` without a tag creates a `div` in the ordinary case; use explicit tags when their semantics matter.
- `{ ... }` groups children; `>` introduces one child; `;` terminates a node without children.
- Quoted strings are text nodes. Attributes use `name=value`; dynamic values can contain `~[...]`.
- Parenthesized expressions belong to the relevant statement or component invocation. They are not a general replacement for attributes.

Mask supports HTML syntax and HTML blocks inside Mask templates. Prefer the surrounding project's syntax and use Mask to keep component composition visible.

## Distinguish the data contexts

Rendering carries two parallel data flows through the tree:

- **Model:** application data passed down to the subtree. Components normally render the model they receive.
- **Scope:** component state made available to the subtree through the component scope chain. Each component can contribute its own scope values while descendants can still resolve values from ancestor scopes.

This lets a component introduce state, such as whether a panel is expanded, without replacing the provided model or adding UI state to it. Scope inheritance is resolved through the component tree; it does not require copying all ancestor values into each component's `scope` object.

| Value | Responsibility |
| --- | --- |
| `model` / `this.model` | Usually application data, propagated to the component's subtree as ordinary objects and arrays |
| `this.scope` | Usually component state, extending the scope available to its subtree; also used for imported modules, component arguments, loop variables, and dependencies |
| `ctx` | Render-level information such as resource location and async coordination |
| `this.parent`, `this.components` | Component ownership and traversal |
| `this.$` | DOM wrapper for the component's rendered elements, available during its end hook |

Unqualified expressions resolve data from the model and applicable component scopes. Use `this` for the controller and `$scope` for explicit scope access in expressions. In controller JavaScript, `this.$scope('userService')` resolves a dependency through the component scope chain. Keep dependency names distinct from model fields to avoid ambiguous lookup.

For example, keep the supplied `title` in the model and the panel's `expanded` state in its scope:

```mask
define ExpandablePanel {
    function onRenderStart () {
        this.scope = { expanded: false };
    }

    slot toggle () {
        this.scope.expanded = !this.scope.expanded;
        return false;
    }

    button x-signal='click: toggle' > '~[title]'
    +if ($scope.expanded) {
        p > 'Details for ~[title]'
    }
}
```

Replacing `this.model` in `onRenderStart` is still useful when a component deliberately selects a different data model for its children. It does not replace the parent's model, but mutating an inherited object is a shared mutation. Use scope when the component only needs to add its own state while preserving the provided model.

## Components and input

```mask
define UserBadge (user) {
    span.user-badge > '~[user.name]'
}

UserBadge(currentUser);
```

Definition arguments provide named scope values. Attributes are another interface, available through `this.attr`, with optional `meta.attributes` conversion and validation. Choose one clear input contract rather than assuming React-style props or browser custom-element semantics.

`define` creates a component definition; a Mask module exports its definitions for import by name. `let` supports locally scoped definitions. For advanced composition, inspect existing uses of `extends`, template merging, and `@placeholder` nodes instead of inventing a children/slot API. A template placeholder is different from a component signal slot.

## Render-time interpolation versus bindings

Use `~[bind: expression]` for bound text and attributes. Use `+if`, `+for`, `+each`, and the other supported `+` statement variants when the UI should respond to data changes. Plain interpolations and ordinary statements evaluate their values during rendering.

```mask
p > 'Initial name: ~[user.name]'
p > 'Current name: ~[bind: user.name]'
p > '~[bind: 1 + calcAge(user.age)]'
input type='text' > dualbind value='user.name';

+if ($scope.expanded) {
    span > 'Hello ~[bind: user.name]'
}
```

The first paragraph is evaluated once for that render. The bound paragraphs update when their dependencies change. `+if` updates its branch when the condition changes. `dualbind` coordinates changes in both directions between an input and the model; a display binding does not replace it.

Do not replace these forms with `observe`/`await` in ordinary `if`, `for`, or `each` statements, or omit `bind:` from bound interpolations. Expression-engine keyword support is not the authoring convention for this guide. For asynchronous data, return a Promise from `onRenderStart`, or use the existing `await (...)` block with its progress, success, and failure branches. JavaScript `async`/`await` and Mask's `await` block are separate from the rolled-back expression-keyword convention.

Mask's binding layer observes ordinary objects; application services do not need to return framework model classes. Updates still need the appropriate binding or rendering mechanism. Do not assume that assigning any field triggers a whole-tree virtual-DOM render, or that replacing `this.model` after rendering rebinds every existing expression to the new object.

## Lists

```mask
// Keep the outer model and expose user through loop scope.
for (user of users) {
    p > '~[title]: ~[user.name]'
}

// Render each item as the current model.
each (users) {
    p > '~[name]'
}

// React to changes in the collection and individual names.
+for (user of users) {
    p > '~[bind: user.name]'
}
```

Use `for` when a named item and the surrounding model are useful. Use `each` when each child should receive an item as its model. Bound collection statements and bindings inside their children solve different problems: changes to the collection versus changes to individual item fields.

Keep substantial data transformations and side effects in services or controller methods. Templates should make the UI's data flow reviewable.

## Source map

- Syntax: `wiki/1.2 Mask.md`; statements: `wiki/3 Statements.md`.
- Parsing and interpolation: `src/parser/mask/parser.ts`, `src/parser/interpolation.ts`.
- Expression evaluation and lookup: `projects/expression/src/eval.ts`, `projects/expression/src/util.ts`.
- Definitions and arguments: `src/feature/define.ts`, `projects/mask-compo/src/util/compo_meta.ts`.
- Statements: `src/statements/`; live statements and bindings: `projects/mask-binding/src/`.
