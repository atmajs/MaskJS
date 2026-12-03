# Controllers, signals, and ownership

## Controller choices

For a component defined in Mask, put its structure in a `define` block. Small methods and slots may live in that definition. For larger behavior, import a JavaScript controller and extend it:

```mask
import UserListController from './UserListController.js';

define UserList extends UserListController {
    slot refresh () {
        this.reload();
        return false;
    }

    button x-signal='click: refresh' > 'Refresh'
    +for (user of users) > p > '~[bind: user.name]'
}
```

The [full controller](../examples/app/components/UserListController.js) extends `mask.Component`. `mask.Compo({...})` is also available for object-style definitions, and `mask.registerHandler(name, Controller)` registers a component directly. Follow the application's established approach; templates can compose either form.

Use `onRenderStart` and `onRenderEnd` for normal lifecycle work. Defining `renderStart`/`renderEnd` yourself can bypass the Component abstraction's template preparation, async handling, events, and DOM references. A raw handler may implement that contract directly, but doing so has more responsibilities.

## Slots and signals

A slot is a named controller function that receives a signal. It is not a DOM content placeholder.

```mask
define UserRow (user) {
    slot choose () {
        this.emitOut('userSelected', user);
        return false;
    }

    button x-signal='click: choose' > '~[user.name]'
}
```

An ancestor handles the semantic signal:

```mask
slot userSelected (sender, user) {
    this.model.selected = user.name;
    return false;
}
```

- `x-signal='click: choose'` turns a DOM event into a component signal. `x-signal='tap: choose'` and `x-tap='choose'` are touch-oriented alternatives supported by the component layer.
- `this.emitOut('userSelected', user)` begins at the emitting controller and walks toward its ancestors.
- `this.emitIn('reset')` begins at the emitting controller and walks down through descendants.
- A slot's first argument is the sender: typically a DOM event for an attribute-generated signal or a component for an imperative signal. Additional arguments follow it.
- Returning `false` stops further propagation along that route. It does not itself call the DOM event's `preventDefault()`.
- In JavaScript controllers, slots can be functions in `slots`, or names mapping to instance methods. TypeScript projects can also use the existing `mask.deco.slot()` decorators with their configured compilation setup.

A returned Promise is not the synchronous `false` propagation sentinel. If a slot starts async work and should consume the signal, start the work and return `false`, as the refresh example does. Handle failures inside that async operation.

Use signals for semantic interactions through component ownership, such as a row selection reaching its list. Call services for data access. Use declared DOM events or direct listeners when the interaction is local to an element rather than an application signal.

## DOM and component references

`this.$` is the configured DOM-library wrapper for the component's rendered root elements. Mask includes a lightweight implementation; do not assume every jQuery plugin/API is present. `this.$.find(...)` searches DOM descendants. `this.find(...)` and `this.closest(...)` search component relationships instead.

`onRenderEnd(elements, model, ctx, container)` can inspect the created elements. Use `slot domInsert` when focus or layout requires the live document. A component might have multiple roots, so do not equate its instance with one DOM node.

`compos` and `meta.refs` support declarative component/element references. Inspect nearby components and the relevant declarations before introducing a new selector convention.

## Cleanup

Keep resource ownership with the component that creates it:

```js
onRenderStart() {
    this.model = { message: '' };
    this.unsubscribe = this.$scope('notifications').subscribe(message => {
        this.model.message = message;
    });
}

dispose() {
    if (this.unsubscribe) {
        this.unsubscribe();
    }
}
```

Here `notifications.subscribe` and its unsubscribe function are an application service contract, not Mask APIs. Initialize the component's model before a subscription that may emit immediately.

Use component-aware removal such as `component.remove()` for mounted components, or the host application's existing disposal integration. Removing raw DOM alone does not express controller cleanup. For externally managed DOM, coordinate component disposal with the host's unmount path. Timers, external subscriptions, and third-party widgets need their own cleanup even when Mask removes its bindings and events.

## Source map

- Class and object-style APIs: `projects/mask-compo/src/compo/Component.ts`, `Compo.ts`, `CompoProto.ts`, `CompoStatics.ts`.
- Public exports: `src/mask.ts`.
- Definitions and inline methods: `src/feature/define.ts`, `src/feature/methods/`.
- Signals and attributes: `projects/mask-compo/src/signal/exports.ts`, `utils.ts`, `attributes.ts`.
- Event/reference setup: `projects/mask-compo/src/compo/events.ts`, `children.ts`.
- Disposal: `projects/mask-compo/src/util/compo.ts`.
- Signal behavior examples: `projects/mask-compo/test/signal.spec.ts`.
