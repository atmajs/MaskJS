module.exports = {
    UserListController: class extends mask.Component {
        async onRenderStart() {
            this.model = { users: [], selected: 'Nobody', error: '', loading: false };
            this.userService = this.$scope('userService');
            await this.reload();
        }

        async reload() {
            if (this.model.loading) {
                return;
            }
            this.model.loading = true;
            this.model.error = '';
            try {
                const users = await this.userService.list();
                if (!this.disposed) {
                    this.model.users = users;
                }
            } catch (error) {
                if (!this.disposed) {
                    this.model.error = error.message || String(error);
                }
            } finally {
                if (!this.disposed) {
                    this.model.loading = false;
                }
            }
        }

        onRenderEnd(elements) {
            // DOM exists here; attachment to the document is a separate phase.
            elements[0].setAttribute('data-rendered', 'true');
        }
    }
};
