
class TemplateStorage {

    static DB_NAME = "ImageStudioDB";
    static DB_VERSION = 1;
    static STORE_NAME = "templates";

    static dbPromise = null;

    // IndexedDB 생성 및 연결
    static open() {

        if (this.dbPromise) {
            return this.dbPromise;
        }

        this.dbPromise = new Promise((resolve, reject) => {

            const request = indexedDB.open(
                this.DB_NAME,
                this.DB_VERSION
            );

            request.onupgradeneeded = () => {

                const db = request.result;

                if (
                    !db.objectStoreNames.contains(
                        this.STORE_NAME
                    )
                ) {

                    const store = db.createObjectStore(
                        this.STORE_NAME,
                        { keyPath: "id" }
                    );

                    store.createIndex(
                        "createdAt",
                        "createdAt",
                        { unique: false }
                    );

                    store.createIndex(
                        "updatedAt",
                        "updatedAt",
                        { unique: false }
                    );
                }
            };

            request.onsuccess = () => {

                const db = request.result;

                db.onversionchange = () => {
                    db.close();
                    this.dbPromise = null;
                };

                resolve(db);
            };

            request.onerror = () => {

                this.dbPromise = null;

                reject(
                    request.error ||
                    new Error(
                        "데이터베이스 연결에 실패했습니다."
                    )
                );
            };
        });

        return this.dbPromise;
    }

    // IndexedDB 작업 공통 처리
    static async execute(mode, operation) {

        const db = await this.open();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                this.STORE_NAME,
                mode
            );

            const store = transaction.objectStore(
                this.STORE_NAME
            );

            let result;

            transaction.oncomplete = () => {
                resolve(result);
            };

            transaction.onerror = () => {

                reject(
                    transaction.error ||
                    new Error(
                        "템플릿 처리에 실패했습니다."
                    )
                );
            };

            transaction.onabort = () => {

                reject(
                    transaction.error ||
                    new Error(
                        "템플릿 작업이 중단되었습니다."
                    )
                );
            };

            try {

                const request = operation(store);

                request.onsuccess = () => {
                    result = request.result;
                };

                request.onerror = () => {
                    reject(request.error);
                };

            } catch (error) {

                transaction.abort();

                reject(error);
            }
        });
    }

    // Create: 새로운 템플릿 저장
    static async create(data) {

        const now = new Date().toISOString();

        const template = {
            ...data,
            id: crypto.randomUUID(),
            createdAt: now,
            updatedAt: now
        };

        await this.execute(
            "readwrite",
            store => store.add(template)
        );

        return template;
    }

    // Read: 전체 템플릿 조회
    static async getAll() {

        const templates = await this.execute(
            "readonly",
            store => store.getAll()
        );

        return templates.sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
        );
    }

    // Read: 특정 템플릿 조회
    static async get(id) {

        const template = await this.execute(
            "readonly",
            store => store.get(id)
        );

        if (!template) {

            throw new Error(
                "저장된 템플릿을 찾을 수 없습니다."
            );
        }

        return template;
    }

    // Update: 기존 템플릿 수정
    static async update(id, data) {

        const db = await this.open();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                this.STORE_NAME,
                "readwrite"
            );

            const store = transaction.objectStore(
                this.STORE_NAME
            );

            let updatedTemplate;

            transaction.oncomplete = () => {
                resolve(updatedTemplate);
            };

            transaction.onerror = () => {
                reject(transaction.error);
            };

            transaction.onabort = () => {

                reject(
                    transaction.error ||
                    new Error("템플릿 수정이 중단되었습니다.")
                );
            };

            const request = store.get(id);

            request.onsuccess = () => {

                const existing = request.result;

                if (!existing) {

                    reject(
                        new Error(
                            "수정할 템플릿을 찾을 수 없습니다."
                        )
                    );

                    transaction.abort();
                    return;
                }

                updatedTemplate = {
                    ...existing,
                    ...data,
                    id: existing.id,
                    createdAt: existing.createdAt,
                    updatedAt: new Date().toISOString()
                };

                store.put(updatedTemplate);
            };
        });
    }

    // Delete: 특정 템플릿 삭제
    static async delete(id) {

        await this.execute(
            "readwrite",
            store => store.delete(id)
        );

        return true;
    }
}
