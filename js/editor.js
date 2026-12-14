
class ImageEditor {

    constructor(canvas) {

        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");

        this.image = null;

        this.aspectRatio = "1:1";

        this.resolutions = {
            "1:1": { width: 1080, height: 1080 },
            "4:5": { width: 1080, height: 1350 },
            "9:16": { width: 1080, height: 1920 }
        };

        this.state = {
            text: "당신의 순간을\n기록하세요.",
            fontSize: 64,
            fontColor: "#ffffff",
            positionX: 50,
            positionY: 75
        };

        this.render();
    }

    async loadImage(file) {

        await ImageValidator.validate(file);

        const url = URL.createObjectURL(file);

        try {

            const image = new Image();

            image.src = url;

            await image.decode();

            if (
                image.naturalWidth *
                image.naturalHeight > 40000000
            ) {
                throw new Error(
                    "이미지 해상도가 너무 높습니다."
                );
            }

            // 검증과 이미지 읽기가 완료된 후에만 교체
            this.image = image;
            this.imageBlob = file;
            this.imageName = file.name;
            this.render();

        } catch (error) {

            throw new Error(
                "이미지를 불러올 수 없습니다. " +
                error.message
            );

        } finally {

            URL.revokeObjectURL(url);
        }
    }

    update(key, value) {

        this.state[key] = value;

        this.render();
    }

    setAspectRatio(ratio) {

        const resolution = this.resolutions[ratio];

        if (!resolution) {
            throw new Error(
                "지원하지 않는 화면 비율입니다."
            );
        }

        this.aspectRatio = ratio;

        this.canvas.width = resolution.width;
        this.canvas.height = resolution.height;

        this.render();
    }

    async downloadImage() {

        // 현재 편집 상태를 최종 렌더링
        this.render();

        const blob = await new Promise(
            (resolve, reject) => {

                this.canvas.toBlob((result) => {

                    if (!result) {
                        reject(
                            new Error(
                                "이미지 생성에 실패했습니다."
                            )
                        );
                        return;
                    }

                    resolve(result);

                }, "image/png");
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        const ratioName =
            this.aspectRatio.replace(":", "x");

        const timestamp = Date.now();

        link.href = url;

        link.download =
            `Image-Studio_${ratioName}_${timestamp}.png`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);
    }

    drawBackground() {

        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;

        const gradient = ctx.createLinearGradient(
            0, 0, width, height
        );

        gradient.addColorStop(0, "#344b70");
        gradient.addColorStop(0.5, "#65558f");
        gradient.addColorStop(1, "#d58d79");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }

    drawImage() {

        if (!this.image) {
            return;
        }

        const width = this.canvas.width;
        const height = this.canvas.height;

        const scale = Math.max(
            width / this.image.naturalWidth,
            height / this.image.naturalHeight
        );

        const drawWidth =
            this.image.naturalWidth * scale;

        const drawHeight =
            this.image.naturalHeight * scale;

        const x = (width - drawWidth) / 2;
        const y = (height - drawHeight) / 2;

        this.ctx.drawImage(
            this.image,
            x,
            y,
            drawWidth,
            drawHeight
        );
    }

    // =====================================
    // 카드 3: 문자 및 이모지 분리 처리
    // =====================================

    getCharacters(text) {

        if (typeof Intl.Segmenter === "function") {

            const segmenter = new Intl.Segmenter(
                "ko",
                { granularity: "grapheme" }
            );

            return Array.from(
                segmenter.segment(text),
                item => item.segment
            );
        }

        return Array.from(text);
    }

    // =====================================
    // 카드 3: 자동 줄바꿈 처리
    // =====================================

    wrapText(text, maxWidth) {

        const ctx = this.ctx;

        const lines = [];

        // 사용자가 직접 입력한 줄바꿈 유지
        const paragraphs = text.split(/\r\n|\r|\n/);

        for (const paragraph of paragraphs) {

            if (paragraph === "") {
                lines.push("");
                continue;
            }

            const words = paragraph.match(
                /\s+|\S+/gu
            ) || [];

            let currentLine = "";

            for (const word of words) {

                const testLine = currentLine + word;

                // 현재 줄에 추가할 수 있는 경우
                if (
                    ctx.measureText(testLine).width
                    <= maxWidth
                ) {
                    currentLine = testLine;
                    continue;
                }

                // 현재 줄 저장
                if (currentLine.trim() !== "") {

                    lines.push(
                        currentLine.trimEnd()
                    );

                    currentLine = "";
                }

                // 자동 줄바꿈 후 불필요한 공백 제거
                if (word.trim() === "") {
                    continue;
                }

                // 단어 자체가 화면 안에 들어가는 경우
                if (
                    ctx.measureText(word).width
                    <= maxWidth
                ) {
                    currentLine = word;
                    continue;
                }

                // 공백 없는 긴 문자열은 문자 단위로 처리
                const characters =
                    this.getCharacters(word);

                for (const character of characters) {

                    const candidate =
                        currentLine + character;

                    if (
                        currentLine !== "" &&
                        ctx.measureText(candidate).width
                        > maxWidth
                    ) {

                        lines.push(currentLine);

                        currentLine = character;

                    } else {

                        currentLine = candidate;
                    }
                }
            }

            lines.push(currentLine.trimEnd());
        }

        return lines;
    }

    // =====================================
    // 카드 3: 문구 렌더링 개선
    // =====================================

    drawText() {

        const ctx = this.ctx;
        const state = this.state;

        if (!state.text || !state.text.trim()) {
            return;
        }

        const width = this.canvas.width;
        const height = this.canvas.height;

        // 화면 가장자리 여백
        const padding = width * 0.05;

        const maxWidth = width - padding * 2;

        let x = width * state.positionX / 100;
        let y = height * state.positionY / 100;

        ctx.save();

        ctx.font =
            `bold ${state.fontSize}px "Malgun Gothic", Arial, sans-serif`;

        ctx.fillStyle = state.fontColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
        ctx.shadowBlur = 8;

        // 자동 줄바꿈 적용
        const lines = this.wrapText(
            state.text,
            maxWidth
        );

        const lineHeight = state.fontSize * 1.4;

        // 가장 긴 줄의 너비 계산
        const longestLineWidth = lines.reduce(
            (max, line) => Math.max(
                max,
                ctx.measureText(line).width
            ),
            0
        );

        const textHeight =
            (lines.length - 1) * lineHeight +
            state.fontSize;

        // 가로 화면 경계 보호
        const halfWidth = longestLineWidth / 2;

        const minX = padding + halfWidth;
        const maxX = width - padding - halfWidth;

        if (minX <= maxX) {

            x = Math.max(
                minX,
                Math.min(x, maxX)
            );

        } else {

            x = width / 2;
        }

        // 세로 화면 경계 보호
        const halfHeight = textHeight / 2;

        const minY = padding + halfHeight;
        const maxY = height - padding - halfHeight;

        if (minY <= maxY) {

            y = Math.max(
                minY,
                Math.min(y, maxY)
            );

        } else {

            y = height / 2;
        }

        const startY =
            y - ((lines.length - 1) * lineHeight) / 2;

        lines.forEach((line, index) => {

            ctx.fillText(
                line,
                x,
                startY + index * lineHeight
            );
        });

        ctx.restore();
    }

    render() {

        this.ctx.clearRect(
            0,
            0,
            this.canvas.width,
            this.canvas.height
        );

        this.drawBackground();
        this.drawImage();
        this.drawText();
    }

// =====================================
// 카드 4: 현재 편집 상태 저장
// =====================================

getSnapshot() {

    return {
        imageBlob: this.imageBlob,
        imageName: this.imageName,
        aspectRatio: this.aspectRatio,

        state: {
            ...this.state
        }
    };
}


// =====================================
// 카드 4: 저장된 편집 상태 복원
// =====================================

async restoreSnapshot(snapshot) {

    if (
        !snapshot ||
        !snapshot.state ||
        !Object.hasOwn(
            this.resolutions,
            snapshot.aspectRatio
        )
    ) {
        throw new Error(
            "올바르지 않은 템플릿 데이터입니다."
        );
    }

    let restoredImage = null;

    if (snapshot.imageBlob) {

        const url = URL.createObjectURL(
            snapshot.imageBlob
        );

        try {

            restoredImage = new Image();

            restoredImage.src = url;

            await restoredImage.decode();

            if (
                restoredImage.naturalWidth *
                restoredImage.naturalHeight > 40000000
            ) {
                throw new Error(
                    "이미지 해상도가 너무 높습니다."
                );
            }

        } finally {

            URL.revokeObjectURL(url);
        }
    }

    // 이미지 복원이 성공한 후 편집 상태 변경
    this.image = restoredImage;

    this.imageBlob =
        snapshot.imageBlob || null;

    this.imageName =
        snapshot.imageName || "";

    this.state = {
        ...snapshot.state
    };

    this.setAspectRatio(
        snapshot.aspectRatio
    );
}



    reset() {

    this.image = null;
    this.imageBlob = null;
    this.imageName = "";

    this.state = {
        text: "당신의 순간을\n기록하세요.",
        fontSize: 64,
        fontColor: "#ffffff",
        positionX: 50,
        positionY: 75
    };

    this.setAspectRatio("1:1");
}

}
