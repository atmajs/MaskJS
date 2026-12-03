# Rendering and lifecycle

## Application entry points

The common declarative entry point is one root template script:

```html
<script type="text/mask" data-run="auto">
    import App from './App.mask';
    App;
</script>
<script src="/lib/mask.js"></script>
```

Load the browser bundle before `DOMContentLoaded` for this automatic path. The engine finds eligible template scripts and inserts rendered output before each script. One root script makes a useful application composition boundary, but the engine supports multiple scripts. `data-run="true"` is the explicit `mask.run(...)` path; a template script without `data-run` does not automatically mount.

Do not confuse this template-script startup with hydrating server-generated HTML. Mask's server rendering and client bootstrap have their own integration and lifecycle; consult `projects/mask-node` for that workflow.

Programmatic rendering accepts:

```js
mask.render(templateOrAst, model, ctx, container, controller);
```

With a container, the builder appends output there. Without one, it returns a node or fragment that the caller can insert. Rendering does not automatically notify components that manually inserted output is now attached.

For synchronous markup without component insertion hooks:

```js
const dom = mask.render("h1 > 'Hello ~[name]'", { name: 'Ada' });
document.querySelector('#app').appendChild(dom);
```

For a component tree with asynchronous work:

```js
const owner = new mask.Component();
const dom = await mask.renderAsync(template, model, null, null, owner);
document.querySelector('#app').appendChild(dom);
mask.Component.signal.emitIn(owner, 'domInsert');
```

The return value is Promise-like. Its Deferred `.done((dom, controller) => ...)` callback supports two values; native `await` receives the first. Keeping an explicit owner avoids losing the controller reference. When rendering an imported template string, supply `ctx.filename` or `ctx.dirname` if its relative imports should resolve somewhere other than the document base.

## How a browser render proceeds

1. Parse Mask or supported HTML syntax into the template AST. Rendering a string caches its parsed template; DOM instances are built for each render.
2. Visit nodes recursively in template order. Carry the model, render context, current DOM container, and owning component.
3. Dispatch by node kind and registered handler. Statements such as `if` and `for` choose which nodes to build. A registered component is handled as a component; an ordinary element creates a DOM element, applies attributes/properties, appends it to the container, then builds its children.
4. Evaluate interpolated text and attribute values against the current model and controller context. Static values stay static. Binding utilities additionally register updates.
5. For a component, create its controller, assign its parent and invocation information, and prepare its attributes and model. The builder calls `renderStart`.
6. The Component implementation prepares the template and calls `onRenderStart(model, ctx, container)`. The hook can assign `this.model` or change `this.nodes`. A returned pending Promise pauses this component's subtree until it settles.
7. Build the component's child nodes using its selected model and the component as their owner. A component does not inherently create a browser custom element or a wrapper tag.
8. After its children are built, call `renderEnd(elements, model, ctx, container)`. The Component implementation sets up `this.$`, declared DOM events, and component references, then calls `onRenderEnd`.
9. After mounting, send `domInsert` into the component tree. `mask.run` does this as part of its startup completion; callers doing their own DOM insertion must do it themselves.

For a synchronous parent and child, start hooks run parent-first and end hooks run child-first. Async subtrees pause and resume, so do not generalize this into a guarantee that every descendant has finished when a synchronous ancestor's end hook runs. Use `renderAsync` for completion of the render context's asynchronous work.

An overridden low-level `render` method takes responsibility for rendering and bypasses ordinary child traversal. This is an extension mechanism, not the normal application hook.

## Choose the right hook

| Need | Use |
| --- | --- |
| Load data or select a view model before children render | `onRenderStart`; return the Promise |
| Inspect created elements or initialize element-local behavior | `onRenderEnd` |
| Focus, measure layout, or initialize a widget needing live DOM | `slots.domInsert` / `slot domInsert` |
| Release subscriptions, timers, or third-party resources | `dispose` and component-aware removal |

```js
async onRenderStart() {
    const service = new UserService();
    this.model = { users: await service.list() };
}
```

Starting asynchronous work without returning its Promise does not make the builder wait. Catch expected data-loading failures and expose an error state when that is the intended UI. Later refreshes happen after rendering; update bound model properties or use the application's explicit rendering strategy rather than expecting hooks to run again automatically.

## Source map

- Public render signatures, caching, and completion: `src/renderer/exports.ts`.
- Template-script scanning, DOM ready, and insertion signal: `src/feature/run.ts`.
- Traversal and dispatch: `src/builder/delegate/builder_buildFactory.ts`.
- Component creation and low-level hooks: `src/builder/delegate/build_component.ts`, `src/builder/resume.ts`.
- Element/text creation: `src/builder/delegate/build_node.ts`, `build_textNode.ts`.
- Application hooks and DOM setup: `projects/mask-compo/src/compo/CompoProto.ts`.
- Async component coordination: `projects/mask-compo/src/compo/async.ts`.
- Background: `wiki/2 Render.md`.
