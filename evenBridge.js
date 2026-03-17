// ===== EVEN SDK BRIDGE (ADAPTER) =====

export class EvenBridge {
    constructor(sdk, logger) {
        this.SDK = sdk;
        this.log = logger || console.log;
        this.bridge = null;
        this.pageCreated = false;
    }

    async init() {
        this.log("Iniciando ponte SDK...");
        try {
            const bridgePromise = window.waitForEvenAppBridge();
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error("Timeout conectando a ponte (10s)")), 10000);
            });

            this.bridge = await Promise.race([bridgePromise, timeoutPromise]);
            this.log("Ponte conectada com sucesso!");

            return await this.setupLayout();
        } catch (err) {
            this.log("Falha na inicialização: " + err.message);
            return false;
        }
    }

    async setupLayout() {
        if (!this.bridge) return false;

        this.log("Configurando layout de alta compatibilidade...");

        const separator = '--------------------------';

        const layoutPayload = {
            containerTotalNum: 3,
            imageObject: [{
                containerID: 1,
                containerName: 'petImg',
                xPosition: 30,
                yPosition: 10,
                width: 182,
                height: 91
            }],
            textObject: [{
                containerID: 2,
                containerName: 'statsText',
                xPosition: 20,
                yPosition: 10,
                width: 600,
                height: 100,
                content: `EVEN BALANCE\n${separator}\nTOTAL BALANCE: 0.00 USD`,
                isEventCapture: 0
            }],
            listObject: [{
                containerID: 3,
                containerName: 'actionsList',
                xPosition: 10,
                yPosition: 60,
                width: 600,
                height: 350,
                itemContainer: {
                    itemCount: 4,
                    itemWidth: 600,
                    itemName: ['RECENT TRANSACTIONS:', separator, ' ', ' '],
                    isItemSelectBorderEn: 0
                },
                isEventCapture: 1
            }]
        };

        try {
            const createReq = this.SDK.CreateStartUpPageContainer ?
                new this.SDK.CreateStartUpPageContainer(layoutPayload) : layoutPayload;

            let res = await this.bridge.createStartUpPageContainer(createReq);
            if (res !== 0) {
                const rebuildReq = this.SDK.RebuildPageContainer ?
                    new this.SDK.RebuildPageContainer(layoutPayload) : layoutPayload;
                await this.bridge.rebuildPageContainer(rebuildReq);
            }

            this.pageCreated = true;
            return true;
        } catch (e) {
            this.log("Erro Layout: " + e.message);
            return false;
        }
    }

    async syncState(state) {
        if (!this.bridge || !this.pageCreated) return;

        try {
            const separator = '---------------------------------';

            const formattedItems = state.transactions.slice(-4).reverse().map(t => {
                const icon = t.type === 'income' ? '↑' : '↓';
                const label = t.category.toUpperCase();
                const sign = t.type === 'expense' ? '-' : '+';
                const amount = `${t.amount.toFixed(2)}`;

                const desc = `${icon} ${label}`.padEnd(20, ' ');
                return `${desc} ${sign}${amount} USD`;
            });

            const listItems = [
                'RECENT TRANSACTIONS:',
                separator,
                ...formattedItems
            ];
            while (listItems.length < 6) listItems.push(' ');

            const listUpdate = {
                containerTotalNum: 3,
                imageObject: [{
                    containerID: 1,
                    containerName: 'petImg',
                    xPosition: 5,
                    yPosition: 10,
                    width: 182,
                    height: 91
                }],
                textObject: [{
                    containerID: 2,
                    containerName: 'statsText',
                    xPosition: 20,
                    yPosition: 5,
                    width: 600,
                    height: 100,
                    content: `EVEN BALANCE\n${separator}\nTOTAL BALANCE: ${state.formattedTotal} USD`,
                    isEventCapture: 0
                }],
                listObject: [{
                    containerID: 3,
                    containerName: 'actionsList',
                    xPosition: 10,
                    yPosition: 70,
                    width: 600,
                    height: 400,
                    itemContainer: {
                        itemCount: listItems.length,
                        itemWidth: 600,
                        itemName: listItems,
                        isItemSelectBorderEn: 0
                    },
                    isEventCapture: 1
                }]
            };

            const listReq = this.SDK.RebuildPageContainer ?
                new this.SDK.RebuildPageContainer(listUpdate) : listUpdate;

            const res = await this.bridge.rebuildPageContainer(listReq);
            this.log(`Sync Result: ${res}`);
        } catch (e) {
            this.log("Erro Sync: " + e.message);
        }
    }
}
