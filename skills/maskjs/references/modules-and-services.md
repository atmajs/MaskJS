# Modules and application services

## Let templates compose the application

The root template selects screens and components. Each component declares its UI dependencies, while services own data access and reusable application behavior. A typical boundary is:

```text
index.html -> App.mask -> components/UserList.mask -> components/UserRow.mask
                 |                  |
          services/UserService.js   +-> UserListController.js
                                    +-> UserList.css
```

The controller requests data from the service and exposes plain objects through `this.model`. The service can be developed and tested independently of Mask. A service may be imported directly by a component or supplied by a parent through scope, arguments, or the application's existing DI container.

The [application example](../examples/app/index.html) imports the service in `App.mask` and supplies it as `scope.userService`. `UserListController` resolves it with `this.$scope('userService')`. This provides a concrete composition boundary for replacing the demo provider with an API client without changing the markup.

## Import forms

```mask
// Named component exported by a Mask module.
import UserList from './components/UserList.mask';
UserList;

// Whole script export object, exposed to template expressions and methods.
import * as UserService from './services/UserService.js';

// Named property of a script export object.
import UserListController from './components/UserListController.js';
define Users extends UserListController {
    h2 > 'Users'
}

// Component-owned stylesheet dependency.
import from './components/UserList.css';

// Plain data.
import * as Settings from './settings.json';
```

For `import UserListController`, the example script exports `{ UserListController: ... }`. For `import * as UserService`, the service exports the object itself. These are Mask import bindings, not browser `import` statements.

A `.mask` module exports its `define` components and generic nodes. `import from './fragment.mask';` embeds that module's ordinary nodes in place; importing a named component makes it available for explicit invocation. A namespace/node import such as `import * as Fragment from './fragment.mask';` lets `Fragment;` render the imported generic nodes.

## Loader and path contract

- Module type is inferred from extension; an extensionless ordinary path defaults to Mask. Use explicit extensions in introductory examples.
- Relative paths resolve from the containing module/component location, or the render context's `filename`/`dirname`, then the configured/document base. Keep paths relative to their owning files.
- `mask.Module.cfg('base', ...)` and prefix/namespace configuration can change resolution. Inspect the application configuration before changing imports.
- Modules are cached by their resolved identity. Importing the same service is not a request for a fresh service instance. Put per-component state in its controller/model, or export a factory when needed.
- Dependencies normally load concurrently and the importing subtree waits for required imports. The default browser script transport serializes script execution to capture its CommonJS-style exports.
- `import async UserList from './UserList.mask';` allows rendering to continue before that dependency is ready. `await UserList { @progress > 'Loading'; }` provides an explicit waiting boundary.
- `import sync from './bundle.js';` provides an ordering boundary where later imports depend on a bundle's registration side effects. Use it for that need, not as the default for all imports.

## Default browser JavaScript loader

The built-in transport inserts ordinary `<script>` elements and captures `module.exports`:

```js
// services/UserService.js
module.exports = {
    async list() {
        const response = await fetch('/api/users');
        if (!response.ok) {
            throw new Error('Unable to load users');
        }
        return response.json();
    }
};
```

This gives an export convention, not a browser implementation of arbitrary Node `require` calls. Keep the module self-contained, use Mask imports to compose dependencies, or configure the application's actual JavaScript loader. Use a function scope or export expression for script-local names if separate classic scripts could otherwise collide in the global lexical scope.

## Native ESM and custom loaders

An application using browser ESM can supply a `getScript` adapter before Mask starts importing modules:

```js
mask.cfg('getScript', function (path) {
    return import(new URL(path, document.baseURI).href);
});
```

The Promise resolves to the module namespace. Use named Mask imports matching the ESM exports, for example `export class UserListController ...` with `import UserListController from './UserListController.js';`. Do not assume default-export fallback; that has separate version/configuration behavior. This adapter is an alternative application configuration, not something to enable for the bundled CommonJS-style example.

Other hooks are `getFile(path)` for text, `getJson(path)` for parsed data, and `getStyle(path)` for styles. They return a Promise/Deferred with the corresponding result. If IncludeJS is present, Mask can select its loader integration; inspect `mask.cfg` and startup code before replacing it.

Recognizing a `.ts`, `.less`, or `.sass` resource does not make the browser understand that language. Serve compiled content or configure an appropriate loader. The no-build examples deliberately use JavaScript and CSS.

## Styles

`import from './UserList.css';` inserts a stylesheet through the default browser transport. CSS remains ordinary document CSS; import ownership does not imply Shadow DOM encapsulation. Namespace selectors with a component root class when isolation is needed.

The current default style transport reports completion after inserting the link, without waiting for its load event. Neither render completion nor `domInsert` guarantees that external styles or fonts have finished loading. A widget requiring those resources should wait for them explicitly or use a style loader with a completion contract suited to that application.

## Source map

- Documentation: `wiki/4 Modules.md`.
- Import orchestration and dependency order: `src/feature/modules/components.ts`.
- Configuration, types, and location: `src/feature/modules/config.ts`, `Opts.ts`, `types.ts`, `utils.ts`.
- Script export lookup: `src/feature/modules/Module/ModuleScript.ts`.
- Resource cache: `src/feature/modules/cache.ts`.
- Loader adapters: `src/feature/modules/loaders.ts`.
- Browser transports: `src/util/resource/transports/script_browser.ts`, `style_browser.ts`.
- Relevant existing examples/tests: `test/dom/modules/import.spec.ts`, `test/tmpl/modules/`.
