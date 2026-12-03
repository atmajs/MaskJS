---
name: maskjs
description: Build and maintain MaskJS applications, templates, components, controllers, bindings, and module imports. Use for application work with Mask markup or for understanding the MaskJS SDK before changing its implementation.
---

# MaskJS

Use the template as the application's composition root. Mask markup describes the UI hierarchy and how components fit together in a compact form that humans can review. Controllers implement component behavior; services and data providers implement application logic independently of the component tree. Components call those services and render ordinary JavaScript objects.

MaskJS parses templates at runtime and builds DOM nodes directly. A browser application can start with one template script and the MaskJS browser bundle, without a template compiler or bundler. JavaScript and CSS can be loaded through Mask imports. TypeScript, decorators, and CSS preprocessors still need suitable tooling or loaders; they are optional authoring choices.

## Working approach

1. Establish the target environment: browser rendering, an existing application, or server rendering with client bootstrap. Check its installed MaskJS version and loader configuration.
2. Read [rendering and lifecycle](references/rendering.md) before changing component initialization or DOM integration.
3. Keep the application composition visible in `.mask` files. Put reusable data access and business logic in services; use controllers to connect them to view models and user actions.
4. Choose the relevant reference and adapt the examples below. Use existing project conventions for dependency injection, module exports, and component registration.
5. Verify the behavior involved: rendering, data updates, imports, signals, or disposal. Documentation of intended modernization is not evidence that an API already exists.

## Essential model

- There are three distinct structures: the template AST, the component/controller tree, and the browser DOM. A component can render multiple elements or no wrapper element. Component signals follow the controller tree.
- Rendering carries two parallel data flows: the model usually provides application data to the subtree, while scope usually provides component state through the component scope chain. Components can extend scope for their descendants without replacing or modifying the provided model. Rendering also carries a render context (`ctx`), DOM container, and current controller.
- The core builder calls `renderStart` and `renderEnd`. The Component abstraction implements those methods and calls application hooks `onRenderStart` and `onRenderEnd`. Prefer the hooks for ordinary components.
- Return a Promise from `onRenderStart` when child rendering must wait for data. Use `renderAsync` when the caller must wait for asynchronous rendering.
- `onRenderEnd` has access to created DOM. Use the `domInsert` slot for work requiring attachment to the live document. Manual DOM insertion needs an explicit insertion signal.
- Use `~[bind: expression]` for live text and attribute bindings, and supported `+` statements such as `+if`, `+for`, and `+each` for reactive control flow. Plain interpolation and ordinary statements are evaluated during rendering. Do not substitute `observe`/`await` keyword expressions for these forms.
- Mask `import` is a runtime module system. Do not assume its default JavaScript transport executes native ESM, TypeScript, or a full CommonJS dependency graph.

## References and examples

| Task | Read | Adapt |
| --- | --- | --- |
| Render or mount an application; understand hook order | [Rendering](references/rendering.md) | [Programmatic rendering](examples/render.html) |
| Write markup, expressions, lists, and bindings | [Markup and data](references/markup-and-data.md) | [UserList.mask](examples/app/components/UserList.mask) |
| Load components, controllers, services, and CSS | [Modules and services](references/modules-and-services.md) | [Complete application](examples/app/index.html) |
| Handle events, child signals, DOM access, and cleanup | [Components](references/components.md) | [Controller](examples/app/components/UserListController.js), [UserRow.mask](examples/app/components/UserRow.mask) |

The application example uses only `.mask`, JavaScript, and CSS. It demonstrates an application service supplied through component scope, an asynchronous controller, a nested component, bindings, and upward signals. Its service returns demo objects; replace that implementation with the project's data provider.

Serve this repository over HTTP and open `/skills/maskjs/examples/app/index.html` or `/skills/maskjs/examples/render.html`. The examples reference `/lib/mask.js`, the repository's existing browser bundle. When copying them into another application, point that script URL at the application's MaskJS browser bundle. No example build step is required. HTTP serving is needed for module requests; opening the files through `file://` is not the intended workflow.

## Documentation and implementation lookup

Paths in the references identify files in the MaskJS repository, not files included with an installed skill. Resolve skill links relative to this directory. In a consuming application, inspect the installed package's declarations and implementation for version-specific details.

Start with `README.md` and the local `wiki/`: `1.2 Mask.md`, `2 Render.md`, `3 Statements.md`, `4 Modules.md`, `5 API.md`, and `6 Handlers.md`. The [upstream wiki](https://github.com/atmajs/maskjs/wiki) contains their published counterparts. The documentation includes historical examples and browser-support claims; check the current implementation rather than copying those claims into new guidance.

For SDK modernization, use the references' source maps to locate the relevant subsystem. Keep existing application behavior explicit when proposing changes, especially lifecycle order, model/scope lookup, module loading, signal propagation, and bindings. The examples describe supported application patterns, not a proposed replacement architecture.
