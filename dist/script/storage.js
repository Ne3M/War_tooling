const storage = {
    dbName: 'LGAnalysisHistory',
    storeName: 'default',
    openDB: (storeName, dbName = storage.dbName) => {
        const openCurrentVersion = () => new Promise((resolve, reject) => {
            const request = indexedDB.open(dbName);
            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => db.close();
                resolve(db);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error(`L'ouverture de la base "${dbName}" est bloquée`));
        });

        const createStore = (version) => new Promise((resolve, reject) => {
            const request = indexedDB.open(dbName, version);
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(storeName)) {
                    db.createObjectStore(storeName);
                }
            };
            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => db.close();
                resolve(db);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error(`La création du store "${storeName}" est bloquée`));
        });

        return openCurrentVersion().then(async (db) => {
            if (db.objectStoreNames.contains(storeName)) {
                return db;
            }

            const version = db.version + 1;
            db.close();
            return createStore(version);
        });
    },
    setItem: async (storeName, key, value, dbName = storage.dbName) => {
        const db = await storage.openDB(storeName, dbName);
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        store.put(value, key);
    },
    getAll: async(storeName, dbName = storage.dbName) => {
        const db = await storage.openDB(storeName, dbName);
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },
    getItem: async(storeName, key, dbName = storage.dbName) => {
        try {
            const db = await storage.openDB(storeName, dbName);
            const transaction = db.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            return new Promise((resolve, reject) => {
                const request = store.get(key);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        } catch (error) {
            return null
        }
    },
    deleteItem: async (storeName, key, dbName = storage.dbName) => {
        const db = await storage.openDB(storeName, dbName);
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        store.delete(key);
    }
    }
