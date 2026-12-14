
document.addEventListener("DOMContentLoaded", () => {

    const canvas =
        document.getElementById("previewCanvas");

    const editor = new ImageEditor(canvas);

    const imageInput =
        document.getElementById("imageInput");

    const fileName =
        document.getElementById("fileName");

    const statusMessage =
        document.getElementById("statusMessage");

    const textInput =
        document.getElementById("textInput");

    const fontSize =
        document.getElementById("fontSize");

    const fontColor =
        document.getElementById("fontColor");

    const positionX =
        document.getElementById("positionX");

    const positionY =
        document.getElementById("positionY");

    const resetBtn =
        document.getElementById("resetBtn");

    const ratioButtons =
        document.querySelectorAll("[data-ratio]");

    const resolutionText =
        document.getElementById("resolutionText");

    const downloadBtn =
        document.getElementById("downloadBtn");

    const saveTemplateBtn =
        document.getElementById("saveTemplateBtn");

    const templateList =
        document.getElementById("templateList");

    const templateCount =
        document.getElementById("templateCount");

    const exportJSONBtn =
    document.getElementById("exportJSONBtn");

    const importJSONBtn =
    document.getElementById("importJSONBtn");

    const jsonInput =
    document.getElementById("jsonInput");    

    let activeTemplateId = null;
    let thumbnailURLs = [];
    let busy = false;


    // =====================================
    // 공통 상태 메시지
    // =====================================

    function setStatus(message, isError = false) {

        statusMessage.textContent =
            (isError ? "⚠ " : "● ") + message;

        statusMessage.classList.toggle(
            "error",
            isError
        );
    }


    // =====================================
    // 중복 작업 방지
    // =====================================

        function setBusy(value) {

        busy = value;

    const controls = [
        imageInput,
        resetBtn,
        downloadBtn,
        saveTemplateBtn,
        exportJSONBtn,
        importJSONBtn,
        jsonInput,
        textInput,
        fontSize,
        fontColor,
        positionX,
        positionY,
        ...ratioButtons,
        ...templateList.querySelectorAll("button")
    ];

    controls.forEach(control => {
        control.disabled = value;
    });
}


    // =====================================
    // 화면비 UI 갱신
    // =====================================

    function updateRatioUI() {

        ratioButtons.forEach(button => {

            const selected =
                button.dataset.ratio === editor.aspectRatio;

            button.classList.toggle(
                "selected",
                selected
            );

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );
        });

        resolutionText.textContent =
            `${canvas.width} × ${canvas.height}`;
    }


    // =====================================
    // 편집 설정 UI 동기화
    // =====================================

    function syncEditorUI() {

        textInput.value = editor.state.text;
        fontSize.value = editor.state.fontSize;
        fontColor.value = editor.state.fontColor;
        positionX.value = editor.state.positionX;
        positionY.value = editor.state.positionY;

        document.getElementById(
            "fontSizeValue"
        ).textContent =
            editor.state.fontSize + "px";

        document.getElementById(
            "positionXValue"
        ).textContent =
            editor.state.positionX + "%";

        document.getElementById(
            "positionYValue"
        ).textContent =
            editor.state.positionY + "%";

        fileName.textContent =
            editor.imageName ||
            "선택된 이미지 없음";

        updateRatioUI();
    }


    // =====================================
    // 화면비 변경
    // =====================================

    ratioButtons.forEach(button => {

        button.addEventListener("click", () => {

            if (busy) return;

            try {

                editor.setAspectRatio(
                    button.dataset.ratio
                );

                updateRatioUI();

                setStatus(
                    `${editor.aspectRatio} 화면 비율 적용 완료`
                );

            } catch (error) {

                setStatus(error.message, true);
            }
        });
    });


    // =====================================
    // 이미지 불러오기
    // =====================================

    imageInput.addEventListener("change", async () => {

        const file = imageInput.files[0];

        if (!file || busy) return;

        setBusy(true);

        setStatus("이미지를 확인하고 있습니다.");

        try {

            await editor.loadImage(file);

            fileName.textContent = file.name;

            setStatus("이미지 불러오기 완료");

        } catch (error) {

            setStatus(error.message, true);

        } finally {

            imageInput.value = "";

            setBusy(false);
        }
    });


    // =====================================
    // 문구 및 글자 설정
    // =====================================

    textInput.addEventListener("input", () => {

        editor.update(
            "text",
            textInput.value
        );

        setStatus("문구 변경 완료");
    });


    fontSize.addEventListener("input", () => {

        const value = Number(fontSize.value);

        editor.update("fontSize", value);

        document.getElementById(
            "fontSizeValue"
        ).textContent = value + "px";
    });


    fontColor.addEventListener("input", () => {

        editor.update(
            "fontColor",
            fontColor.value
        );
    });


    positionX.addEventListener("input", () => {

        const value = Number(positionX.value);

        editor.update("positionX", value);

        document.getElementById(
            "positionXValue"
        ).textContent = value + "%";
    });


    positionY.addEventListener("input", () => {

        const value = Number(positionY.value);

        editor.update("positionY", value);

        document.getElementById(
            "positionYValue"
        ).textContent = value + "%";
    });


    // =====================================
    // PNG 다운로드
    // =====================================

    downloadBtn.addEventListener("click", async () => {

        if (busy) return;

        setBusy(true);

        setStatus("이미지를 생성하고 있습니다.");

        try {

            await editor.downloadImage();

            setStatus(
                "PNG 이미지 다운로드 요청 완료"
            );

        } catch (error) {

            setStatus(error.message, true);

        } finally {

            setBusy(false);
        }
    });


    // =====================================
    // 썸네일 이미지 생성
    // =====================================

    function createThumbnail() {

        return new Promise((resolve, reject) => {

            editor.render();

            const thumbnailCanvas =
                document.createElement("canvas");

            const maxSize = 320;

            const scale = Math.min(
                maxSize / canvas.width,
                maxSize / canvas.height
            );

            thumbnailCanvas.width =
                Math.round(canvas.width * scale);

            thumbnailCanvas.height =
                Math.round(canvas.height * scale);

            const ctx =
                thumbnailCanvas.getContext("2d");

            ctx.drawImage(
                canvas,
                0,
                0,
                thumbnailCanvas.width,
                thumbnailCanvas.height
            );

            thumbnailCanvas.toBlob(blob => {

                if (!blob) {

                    reject(
                        new Error("썸네일 생성 실패")
                    );

                    return;
                }

                resolve(blob);

            }, "image/png");
        });
    }


    // =====================================
    // 템플릿 저장 데이터 생성
    // =====================================

    async function createTemplateData(name) {

        const snapshot = editor.getSnapshot();

        const thumbnail =
            await createThumbnail();

        // 원본 이미지의 메타데이터 제거
        // 편집된 결과가 아닌 원본 크기로 재인코딩
        if (editor.image) {

            const cleanCanvas =
                document.createElement("canvas");

            cleanCanvas.width =
                editor.image.naturalWidth;

            cleanCanvas.height =
                editor.image.naturalHeight;

            cleanCanvas.getContext("2d").drawImage(
                editor.image,
                0,
                0
            );

            snapshot.imageBlob =
                await new Promise((resolve, reject) => {

                    cleanCanvas.toBlob(blob => {

                        if (!blob) {
                            reject(new Error(
                                "이미지 저장에 실패했습니다."
                            ));
                            return;
                        }

                        resolve(blob);

                    }, "image/png");
                });

            snapshot.imageName = "template-image.png";
        }

        return {
            name: name,
            ...snapshot,
            thumbnail: thumbnail
        };
    }


    // =====================================
    // 날짜 표시
    // =====================================

    function formatDate(value) {

        return new Date(value).toLocaleString(
            "ko-KR",
            {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit"
            }
        );
    }


    // =====================================
    // 기존 썸네일 URL 해제
    // =====================================

    function clearThumbnailURLs() {

        thumbnailURLs.forEach(url => {
            URL.revokeObjectURL(url);
        });

        thumbnailURLs = [];
    }


    // =====================================
    // 선택된 템플릿 강조
    // =====================================

    function updateActiveTemplateUI() {

        templateList.querySelectorAll(
            ".template-card"
        ).forEach(card => {

            card.classList.toggle(
                "active",
                card.dataset.id === activeTemplateId
            );
        });
    }


    // =====================================
    // 템플릿 버튼 생성
    // =====================================

    function createActionButton(
        text,
        className,
        handler
    ) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.textContent = text;

        button.className = className;

        button.disabled = busy;

        button.addEventListener(
            "click",
            handler
        );

        return button;
    }


    // =====================================
    // 개별 템플릿 카드 생성
    // =====================================

    function createTemplateCard(template) {

        const card =
            document.createElement("div");

        card.className = "template-card";

        card.dataset.id = template.id;

        if (template.id === activeTemplateId) {

            card.classList.add("active");
        }


        // 썸네일

        if (template.thumbnail) {

            const image =
                document.createElement("img");

            const url =
                URL.createObjectURL(
                    template.thumbnail
                );

            thumbnailURLs.push(url);

            image.src = url;

            image.alt =
                template.name + " 미리보기";

            image.className =
                "template-thumbnail";

            card.appendChild(image);
        }


        // 템플릿 정보

        const info =
            document.createElement("div");

        info.className = "template-info";

        const name =
            document.createElement("div");

        name.className = "template-name";

        name.textContent = template.name;

        const meta =
            document.createElement("div");

        meta.className = "template-meta";

        meta.textContent =
            `${template.aspectRatio} · 수정 ${formatDate(
                template.updatedAt
            )}`;

        info.append(name, meta);


        // CRUD 버튼

        const actions =
            document.createElement("div");

        actions.className = "template-actions";

        const loadButton =
            createActionButton(
                "불러오기",
                "load-btn",
                () => loadTemplate(template.id)
            );

        const updateButton =
            createActionButton(
                "수정",
                "update-btn",
                () => updateTemplate(template.id)
            );

        const deleteButton =
            createActionButton(
                "삭제",
                "danger",
                () => deleteTemplate(template.id)
            );

        actions.append(
            loadButton,
            updateButton,
            deleteButton
        );

        card.append(info, actions);

        return card;
    }


    // =====================================
    // 템플릿 목록 조회
    // =====================================

    async function renderTemplates() {

        const templates =
            await TemplateStorage.getAll();

        clearThumbnailURLs();

        templateList.replaceChildren();

        templateCount.textContent =
            `${templates.length}개`;

        if (templates.length === 0) {

            const empty =
                document.createElement("div");

            empty.className = "empty-template";

            empty.innerHTML = `
                <div class="template-icon">▧</div>
                <p>저장된 템플릿이 없습니다.</p>
                <small>
                    현재 작업을 템플릿으로
                    저장해 보세요.
                </small>
            `;

            templateList.appendChild(empty);

            return;
        }

        templates.forEach(template => {

            templateList.appendChild(
                createTemplateCard(template)
            );
        });
    }


    // =====================================
    // CREATE: 새로운 템플릿 저장
    // =====================================

    saveTemplateBtn.addEventListener(
        "click",
        async () => {

            if (busy) return;

            const input = prompt(
                "저장할 템플릿 이름을 입력하세요.",
                "나의 디자인"
            );

            if (input === null) return;

            const name = input.trim();

            if (!name || name.length > 60) {

                setStatus(
                    "템플릿 이름은 1~60자로 입력해 주세요.",
                    true
                );

                return;
            }

            setBusy(true);

            setStatus("템플릿을 저장하고 있습니다.");

            try {

                const data =
                    await createTemplateData(name);

                const template =
                    await TemplateStorage.create(data);

                activeTemplateId = template.id;

                await renderTemplates();

                setStatus(
                    `"${name}" 템플릿 저장 완료`
                );

            } catch (error) {

                setStatus(error.message, true);

            } finally {

                setBusy(false);
            }
        }
    );


    // =====================================
    // READ: 템플릿 불러오기
    // =====================================

    async function loadTemplate(id) {

        if (busy) return;

        if (!confirm(
            "현재 편집 내용을 저장된 템플릿으로 교체할까요?"
        )) {
            return;
        }

        setBusy(true);

        try {

            const template =
                await TemplateStorage.get(id);

            await editor.restoreSnapshot(template);

            activeTemplateId = template.id;

            syncEditorUI();

            updateActiveTemplateUI();

            setStatus(
                `"${template.name}" 불러오기 완료`
            );

        } catch (error) {

            setStatus(error.message, true);

        } finally {

            setBusy(false);
        }
    }


    // =====================================
    // UPDATE: 기존 템플릿 수정
    // =====================================

    async function updateTemplate(id) {

        if (busy) return;

        setBusy(true);

        try {

            const existing =
                await TemplateStorage.get(id);

            if (!confirm(
                `"${existing.name}" 템플릿을 현재 편집 내용으로 수정할까요?`
            )) {
                return;
            }

            const input = prompt(
                "템플릿 이름을 입력하세요.",
                existing.name
            );

            if (input === null) return;

            const name = input.trim();

            if (!name || name.length > 60) {

                setStatus(
                    "템플릿 이름은 1~60자로 입력해 주세요.",
                    true
                );

                return;
            }

            const data =
                await createTemplateData(name);

            await TemplateStorage.update(
                id,
                data
            );

            activeTemplateId = id;

            await renderTemplates();

            setStatus(
                `"${name}" 템플릿 수정 완료`
            );

        } catch (error) {

            setStatus(error.message, true);

        } finally {

            setBusy(false);
        }
    }


    // =====================================
    // DELETE: 템플릿 삭제
    // =====================================

    async function deleteTemplate(id) {

        if (busy) return;

        setBusy(true);

        try {

            const template =
                await TemplateStorage.get(id);

            if (!confirm(
                `"${template.name}" 템플릿을 삭제할까요?`
            )) {
                return;
            }

            await TemplateStorage.delete(id);

            if (activeTemplateId === id) {

                activeTemplateId = null;
            }

            await renderTemplates();

            setStatus(
                `"${template.name}" 템플릿 삭제 완료`
            );

        } catch (error) {

            setStatus(error.message, true);

        } finally {

            setBusy(false);
        }
    }


    // =====================================
    // 현재 편집 내용 초기화
    // =====================================

    resetBtn.addEventListener("click", () => {

        if (busy) return;

        if (!confirm(
            "현재 편집 내용을 초기화할까요?"
        )) {
            return;
        }

        editor.reset();

        activeTemplateId = null;

        syncEditorUI();

        updateActiveTemplateUI();

        setStatus(
            "편집 내용이 초기화되었습니다."
        );
    });

    // =====================================
    // 카드 5: JSON 내보내기 및 가져오기
    // =====================================

    const JSON_MAX_SIZE = 30 * 1024 * 1024;

    function blobToDataURL(blob) {

        return new Promise((resolve, reject) => {

            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);

            reader.onerror = () => reject(
                new Error("이미지 변환 실패")
            );

            reader.readAsDataURL(blob);
        });
    }


    // =====================================
    // 이미지 재인코딩 및 메타데이터 제거
    // =====================================

    function cleanImageBlob(image) {

        const cleanCanvas =
            document.createElement("canvas");

        cleanCanvas.width = image.naturalWidth;
        cleanCanvas.height = image.naturalHeight;

        cleanCanvas.getContext("2d").drawImage(
            image,
            0,
            0
        );

        return new Promise((resolve, reject) => {

            cleanCanvas.toBlob(blob => {

                if (blob) {
                    resolve(blob);
                } else {
                    reject(
                        new Error("이미지 변환 실패")
                    );
                }

            }, "image/png");
        });
    }


    // =====================================
    // JSON 내부 이미지 검증
    // =====================================

    async function decodeJSONImage(dataURL) {

        if (dataURL === null) return null;

        const binary = atob(dataURL.split(",")[1]);

        const bytes = Uint8Array.from(
            binary,
            c => c.charCodeAt(0)
        );

        const signature = [
            137, 80, 78, 71, 13, 10, 26, 10
        ];

        if (!signature.every(
            (value, i) => bytes[i] === value
        )) {
            throw new Error(
                "실제 PNG 이미지 데이터가 아닙니다."
            );
        }

        if (
            bytes.length < 33 ||
            bytes[12] !== 73 ||
            bytes[13] !== 72 ||
            bytes[14] !== 68 ||
            bytes[15] !== 82
        ) {
            throw new Error(
                "PNG 이미지 헤더가 올바르지 않습니다."
            );
        }

        const view = new DataView(bytes.buffer);

        const width = view.getUint32(16);
        const height = view.getUint32(20);

        if (
            !width ||
            !height ||
            width * height > 40000000
        ) {
            throw new Error(
                "이미지 해상도가 허용 범위를 초과합니다."
            );
        }

        const blob = new Blob(
            [bytes],
            { type: "image/png" }
        );

        const url = URL.createObjectURL(blob);

        try {

            const image = new Image();

            image.src = url;

            await image.decode();

            if (
                image.naturalWidth *
                image.naturalHeight > 40000000
            ) {
                throw new Error(
                    "이미지 해상도가 허용 범위를 초과합니다."
                );
            }

            return await cleanImageBlob(image);

        } finally {

            URL.revokeObjectURL(url);
        }
    }


    // =====================================
    // JSON 내보내기
    // =====================================

    exportJSONBtn.addEventListener("click", async () => {

        if (busy) return;

        setBusy(true);

        setStatus("JSON 파일을 생성하고 있습니다.");

        try {

            const snapshot = editor.getSnapshot();

            const imageData = editor.image
                ? await blobToDataURL(
                    await cleanImageBlob(editor.image)
                )
                : null;

            const data = {

                version: 1,

                aspectRatio: snapshot.aspectRatio,

                state: {
                    text: snapshot.state.text,
                    fontSize: snapshot.state.fontSize,
                    fontColor: snapshot.state.fontColor,
                    positionX: snapshot.state.positionX,
                    positionY: snapshot.state.positionY
                },

                imageData
            };

            const blob = new Blob(
                [JSON.stringify(data, null, 2)],
                { type: "application/json" }
            );

            if (blob.size > JSON_MAX_SIZE) {

                throw new Error(
                    "JSON 파일이 30MB를 초과합니다. 더 작은 이미지를 사용해 주세요."
                );
            }

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                `Image-Studio_${Date.now()}.json`;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(
                () => URL.revokeObjectURL(url),
                1000
            );

            setStatus(
                "JSON 내보내기 완료 (다운로드 요청)"
            );

        } catch (error) {

            setStatus(error.message, true);

        } finally {

            setBusy(false);
        }
    });


    // =====================================
    // JSON 파일 선택
    // =====================================

    importJSONBtn.addEventListener("click", () => {

        if (busy) return;

        jsonInput.click();
    });


    // =====================================
    // JSON 가져오기 및 편집 상태 복원
    // =====================================

    jsonInput.addEventListener("change", async () => {

        const file = jsonInput.files[0];

        if (!file || busy) return;

        setBusy(true);

        setStatus("JSON 파일을 검증하고 있습니다.");

        try {

            // 검증이 끝나기 전에는
            // 기존 편집 상태를 변경하지 않는다.

            const data =
                await JSONValidator.validate(file);

            const imageBlob =
                await decodeJSONImage(data.imageData);

            if (!confirm(
                "현재 편집 내용을 JSON 파일의 내용으로 교체할까요?"
            )) {

                setStatus(
                    "JSON 가져오기를 취소했습니다."
                );

                return;
            }

            await editor.restoreSnapshot({

                imageBlob,

                imageName: imageBlob
                    ? "imported-image.png"
                    : "",

                aspectRatio: data.aspectRatio,

                state: data.state
            });

            activeTemplateId = null;

            syncEditorUI();

            updateActiveTemplateUI();

            // 기존 IndexedDB 템플릿은 변경하지 않는다.

            setStatus(
                "JSON 가져오기 및 편집 상태 복원 완료"
            );

        } catch (error) {

            setStatus(
                "JSON 가져오기 실패: " + error.message,
                true
            );

        } finally {

            jsonInput.value = "";

            setBusy(false);
        }
    });


    // =====================================
    // 최초 실행 및 저장 데이터 복원
    // =====================================

    async function initialize() {

        setBusy(true);

        try {

            syncEditorUI();

            await TemplateStorage.open();

            await renderTemplates();

            setStatus("편집 준비 완료");

        } catch (error) {

            setStatus(
                "템플릿 저장소 연결 실패: " +
                error.message,
                true
            );

        } finally {

            setBusy(false);
        }
    }

    initialize();

});
