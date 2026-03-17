// ===== STATE MANAGEMENT (MODEL) =====

export class FinanceState {
    constructor() {
        this.transactions = JSON.parse(localStorage.getItem('transactions')) || [];
        this.categories = JSON.parse(localStorage.getItem('categories')) || ["UBER", "FOOD", "MARKET", "TRANSPORT", "SALARY"];
        this.onStateChange = null;
    }

    notify() {
        if (this.onStateChange) {
            this.onStateChange(this.getState());
        }
        this.save();
    }

    getState() {
        const total = this.calculateTotal();
        return {
            transactions: this.transactions,
            categories: this.categories,
            total: total,
            formattedTotal: total.toFixed(2),
            last3: this.transactions.slice(-3).reverse()
        };
    }

    calculateTotal() {
        return this.transactions.reduce((acc, t) => {
            if (t.type === 'income') return acc + t.amount;
            if (t.type === 'expense') return acc - t.amount;
            return acc;
        }, 0);
    }

    addTransaction(amount, type, category) {
        const newTransaction = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            amount,
            type,
            category: category.toUpperCase(),
            date: new Date().toISOString().split('T')[0]
        };
        this.transactions.push(newTransaction);
        this.notify();
    }

    removeTransaction(id) {
        this.transactions = this.transactions.filter(t => t.id !== id);
        this.notify();
    }

    addCategory(name) {
        const upper = name.trim().toUpperCase();
        if (upper && !this.categories.includes(upper)) {
            this.categories.push(upper);
            this.notify();
        }
    }

    removeCategory(name) {
        this.categories = this.categories.filter(c => c !== name);
        this.notify();
    }

    save() {
        localStorage.setItem('transactions', JSON.stringify(this.transactions));
        localStorage.setItem('categories', JSON.stringify(this.categories));
    }
}
