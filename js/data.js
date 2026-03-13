const DataManager = {
    // Keys
    KEYS: {
        USERS: 'shop_users',
        PRODUCTS: 'shop_products',
        SALES: 'shop_sales',
        REQUISITIONS: 'shop_requisitions',
        CURRENT_USER: 'shop_current_user',
        USER_INVENTORY: 'shop_user_inventory'
    },

    // Initial Data
    init() {
        // Always ensure users are set correctly for role testing
        const defaultUsers = [
            { id: 1, password: '123456', name: 'Title', role: 'owner' },
            { id: 2, password: '1234567899', name: '69063241', role: 'admin' },
            { id: 3, password: 'password', name: 'Manager', role: 'manager' },
            { id: 4, password: 'password', name: 'Cashier', role: 'cashier' }
        ];
        // Merge or overwrite users? Overwriting ensures roles are correct as per latest request.
        localStorage.setItem(this.KEYS.USERS, JSON.stringify(defaultUsers));

        if (!localStorage.getItem(this.KEYS.PRODUCTS)) {
            const defaultProducts = [
                { id: 101, name: 'Premium Coffee', price: 120, stock: 50, category: 'Beverage', image: '☕' },
                { id: 102, name: 'Green Tea', price: 90, stock: 30, category: 'Beverage', image: '🍵' },
                { id: 103, name: 'Cheese Cake', price: 150, stock: 15, category: 'Dessert', image: '🍰' },
                { id: 104, name: 'Mechanical Keyboard', price: 3500, stock: 5, category: 'Electronics', image: '⌨️' },
                { id: 105, name: 'Gaming Mouse', price: 1200, stock: 10, category: 'Electronics', image: '🖱️' },
            ];
            localStorage.setItem(this.KEYS.PRODUCTS, JSON.stringify(defaultProducts));
        }

        if (!localStorage.getItem(this.KEYS.SALES)) {
            localStorage.setItem(this.KEYS.SALES, JSON.stringify([]));
        }

        if (!localStorage.getItem(this.KEYS.REQUISITIONS)) {
            localStorage.setItem(this.KEYS.REQUISITIONS, JSON.stringify([]));
        }

        if (!localStorage.getItem(this.KEYS.USER_INVENTORY)) {
            localStorage.setItem(this.KEYS.USER_INVENTORY, JSON.stringify([]));
        }
    },

    // User Methods
    getUsers() {
        return JSON.parse(localStorage.getItem(this.KEYS.USERS) || '[]');
    },

    authenticate(name, password) {
        const users = this.getUsers();
        return users.find(u => u.name === name && u.password === password);
    },

    // Product Methods
    getProducts() {
        return JSON.parse(localStorage.getItem(this.KEYS.PRODUCTS) || '[]');
    },

    saveProduct(product) {
        const products = this.getProducts();
        if (product.id) {
            const index = products.findIndex(p => p.id === product.id);
            if (index !== -1) {
                products[index] = product;
            }
        } else {
            product.id = Date.now();
            products.push(product);
        }
        localStorage.setItem(this.KEYS.PRODUCTS, JSON.stringify(products));
        return product;
    },

    deleteProduct(id) {
        const products = this.getProducts().filter(p => p.id !== id);
        localStorage.setItem(this.KEYS.PRODUCTS, JSON.stringify(products));
    },

    // Sales Methods
    getSales() {
        return JSON.parse(localStorage.getItem(this.KEYS.SALES) || '[]');
    },

    addSale(saleData) {
        const sales = this.getSales();
        const newSale = {
            id: Date.now(),
            date: new Date().toISOString(),
            ...saleData
        };
        sales.push(newSale);
        localStorage.setItem(this.KEYS.SALES, JSON.stringify(sales));

        // Deduct stock
        const products = this.getProducts();
        newSale.items.forEach(item => {
            const product = products.find(p => p.id === item.id);
            if (product) {
                product.stock -= item.quantity;
            }
        });
        localStorage.setItem(this.KEYS.PRODUCTS, JSON.stringify(products));

        return newSale;
    },

    // Requisition Methods
    getRequisitions() {
        return JSON.parse(localStorage.getItem(this.KEYS.REQUISITIONS) || '[]');
    },

    addRequisition(reqData) {
        const reqs = this.getRequisitions();
        const newReq = {
            id: Date.now(),
            date: new Date().toISOString(),
            status: 'pending',
            ...reqData
        };
        reqs.push(newReq);
        localStorage.setItem(this.KEYS.REQUISITIONS, JSON.stringify(reqs));
        return newReq;
    },

    // User Inventory Methods
    getUserInventory(userId) {
        const inventories = JSON.parse(localStorage.getItem(this.KEYS.USER_INVENTORY) || '[]');
        const userInv = inventories.find(inv => inv.userId === userId);
        return userInv ? userInv.items : [];
    },

    addToUserInventory(userId, items) {
        let inventories = JSON.parse(localStorage.getItem(this.KEYS.USER_INVENTORY) || '[]');
        let userInvIndex = inventories.findIndex(inv => inv.userId === userId);

        if (userInvIndex === -1) {
            inventories.push({ userId: userId, items: [] });
            userInvIndex = inventories.length - 1;
        }

        const userItems = inventories[userInvIndex].items;

        items.forEach(newItem => {
            const existingItem = userItems.find(i => i.id === newItem.id);
            if (existingItem) {
                existingItem.quantity += newItem.quantity;
            } else {
                userItems.push({ ...newItem });
            }
        });

        inventories[userInvIndex].items = userItems;
        localStorage.setItem(this.KEYS.USER_INVENTORY, JSON.stringify(inventories));
    },

    updateRequisitionStatus(id, status, approverId, approverRole) {
        const reqs = this.getRequisitions();
        const req = reqs.find(r => r.id === id);
        if (req) {
            // Prevent double approval if already processed
            if (req.status === 'approved' || req.status === 'rejected') {
                return;
            }

            req.status = status;
            req.approverId = approverId;
            req.approverRole = approverRole; // Store the selected role
            const approver = this.getUsers().find(u => u.id === approverId);
            req.approverName = approver ? approver.name : 'Unknown';
            req.approvedDate = new Date().toISOString();

            if (status === 'approved') {
                const products = this.getProducts();

                // Deduct from Main Stock
                req.items.forEach(item => {
                    const product = products.find(p => p.id === item.id);
                    if (product) {
                        product.stock -= item.quantity;
                    }
                });
                localStorage.setItem(this.KEYS.PRODUCTS, JSON.stringify(products));

                // Add to Requester's Personal Inventory
                this.addToUserInventory(req.requesterId, req.items);
            }

            localStorage.setItem(this.KEYS.REQUISITIONS, JSON.stringify(reqs));
        }
    }
};

// Initialize on load
DataManager.init();
