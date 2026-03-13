const Auth = {
    user: null,

    init() {
        const storedUser = localStorage.getItem('shop_current_user');
        if (storedUser) {
            this.user = JSON.parse(storedUser);
        }
    },

    login(name, password) {
        const users = JSON.parse(localStorage.getItem('shop_users') || '[]');
        const userIndex = users.findIndex(u => u.name === name && u.password === password);

        if (userIndex !== -1) {
            const user = users[userIndex];

            // Update last login
            user.lastLogin = new Date().toISOString();
            users[userIndex] = user;
            localStorage.setItem('shop_users', JSON.stringify(users));

            const { password, ...safeUser } = user;
            this.user = safeUser;
            localStorage.setItem('shop_current_user', JSON.stringify(safeUser));
            return true;
        }
        return false;
    },

    logout() {
        this.user = null;
        localStorage.removeItem('shop_current_user');
        window.location.href = 'login.html';
    },

    requireAuth() {
        if (!this.user) {
            window.location.href = 'login.html';
        }
    },

    // Check if user has permission
    // Owner always has permission
    canAccess(feature) {
        if (!this.user) return false;
        if (this.user.role === 'owner') return true;

        const permissions = {
            'dashboard': ['admin', 'manager', 'cashier'],
            'products': ['admin'],
            'pos': ['cashier'],
            'sales': ['admin'],
            'requisitions': ['admin', 'manager', 'cashier'],
            'approvals': ['admin', 'manager']
        };

        const allowedRoles = permissions[feature] || [];
        return allowedRoles.includes(this.user.role);
    }
};

Auth.init();
