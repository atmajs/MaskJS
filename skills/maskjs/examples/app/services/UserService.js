// The default Mask script loader captures module.exports.
// Replace this provider with an API client without changing the components.
module.exports = {
    async list() {
        return [
            { id: 1, name: 'Ada' },
            { id: 2, name: 'Grace' }
        ];
    }
};
