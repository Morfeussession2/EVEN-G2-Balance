// ===== MAIN ORCHESTRATOR (CONTROLLER) =====

import { FinanceState } from './state.js';
import { EvenBridge } from './evenBridge.js';

class App {
    constructor() {
        this.state = new FinanceState();
        this.bridge = null; // Initialized in init()

        // Cache Elements
        this.balanceEl = document.getElementById('total-balance');
        this.hudBalanceEl = document.getElementById('hud-balance');
        this.transactionListEl = document.getElementById('transaction-list');
        this.hudTransactionsEl = document.getElementById('hud-transactions');
        this.categorySelect = document.getElementById('category');
        this.categoryTagsEl = document.getElementById('category-list-tags');
        this.transactionForm = document.getElementById('transaction-form');
        this.dashboard = document.getElementById('dashboard');
        this.hudMode = document.getElementById('hud-mode');

        this.init();
    }

    appendLog(msg) {
        console.log(`[AppLog] ${msg}`);
        if (!this.transactionListEl) return;
        const p = document.createElement('p');
        p.className = 'debug-log';
        p.style.fontSize = '10px';
        p.style.color = '#777';
        p.style.margin = '1px 0';
        p.textContent = `> ${new Date().toLocaleTimeString()}: ${msg}`;
        this.transactionListEl.prepend(p);
    }

    async init() {
        this.appendLog("Iniciando controle mestre...");

        // 1. Bind State Events
        this.state.onStateChange = (next) => {
            this.render(next);
            if (this.bridge) this.bridge.syncState(next);
        };

        // 2. Initial Render
        this.render(this.state.getState());

        // 3. Initialize Bridge
        setTimeout(async () => {
            if (window.SDK) {
                this.bridge = new EvenBridge(window.SDK, (m) => this.appendLog(m));
                await this.bridge.init();
            } else {
                this.appendLog("Erro: SDK global nao encontrado.");
            }
        }, 800);

        // 4. Setup Event Listeners
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Form Submit
        this.transactionForm.onsubmit = (e) => {
            e.preventDefault();
            const amount = parseFloat(document.getElementById('amount').value);
            const type = document.getElementById('type').value;
            const category = document.getElementById('category').value;
            this.state.addTransaction(amount, type, category);
            this.transactionForm.reset();
            this.appendLog(`Transação: ${category} registrada.`);
        };

        // Add Category
        document.getElementById('add-category').onclick = () => {
            const input = document.getElementById('new-category');
            this.state.addCategory(input.value);
            input.value = '';
        };

        // HUD Toggle
        document.getElementById('toggle-hud').onclick = () => {
            this.dashboard.classList.add('hidden');
            this.hudMode.classList.remove('hidden');
        };

        document.getElementById('exit-hud').onclick = () => {
            this.hudMode.classList.add('hidden');
            this.dashboard.classList.remove('hidden');
        };

        // Global exposing for inline clicks (temporary fix for existing HTML)
        window.removeCategory = (name) => this.state.removeCategory(name);
        window.removeTransaction = (id) => this.state.removeTransaction(id);
    }

    render(state) {
        // 1. Update Balance
        this.balanceEl.textContent = `$${state.formattedTotal}`;
        this.hudBalanceEl.textContent = `$${state.formattedTotal}`;

        // 2. Render categories
        this.categorySelect.innerHTML = state.categories.map(c => `<option value="${c}">${c}</option>`).join('');
        this.categoryTagsEl.innerHTML = state.categories.map(c => `
            <span class="tag">
                ${c} 
                <span class="remove" onclick="removeCategory('${c}')">&times;</span>
            </span>
        `).join('');

        // 3. Render Transactions Dashboard
        const existingItems = this.transactionListEl.querySelectorAll('.transaction-item');
        existingItems.forEach(el => el.remove());

        const itemsHtml = state.transactions.slice().reverse().map(t => `
            <div class="transaction-item">
                <div>
                    <strong class="${t.type}">${t.type === 'expense' ? 'OUT' : 'IN'}</strong>
                    <span>${t.category}</span>
                </div>
                <strong class="${t.type}">${t.type === 'expense' ? '-' : '+'}$${t.amount.toFixed(2)}</strong>
                <button onclick="removeTransaction('${t.id}')" style="cursor:pointer; border:none; background:none;">DELETE</button>
            </div>
        `).join('');

        const noTrans = this.transactionListEl.querySelector('p');
        if (noTrans && noTrans.textContent.includes('No transactions')) {
            if (state.transactions.length > 0) noTrans.remove();
        }

        const div = document.createElement('div');
        div.innerHTML = itemsHtml;
        this.transactionListEl.appendChild(div);

        // 4. Render HUD Preview (on web)
        this.hudTransactionsEl.innerHTML = state.last3.map(t => `
            <div class="hud-item ${t.type}">
                <span>${t.type.toUpperCase()} ${t.category}</span>
                <span>${t.type === 'expense' ? '-' : '+'}${Math.floor(t.amount)}</span>
            </div>
        `).join('');
    }
}

// Start the APP
new App();
