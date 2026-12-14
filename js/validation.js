
const ImageValidator = {

    async validate(file) {

        if (!file) {
            throw new Error("선택된 파일이 없습니다.");
        }

        const allowedExtension = /\.(png|jpe?g)$/i;

        if (!allowedExtension.test(file.name)) {
            throw new Error(
                "지원하지 않는 파일 형식입니다. PNG 또는 JPEG만 가능합니다."
            );
        }

        const maxSize = 20 * 1024 * 1024;

        if (file.size > maxSize) {
            throw new Error(
                "이미지 파일은 20MB 이하만 사용할 수 있습니다."
            );
        }

        const buffer = await file.slice(0, 8).arrayBuffer();
        const bytes = new Uint8Array(buffer);

        const pngSignature = [
            137, 80, 78, 71, 13, 10, 26, 10
        ];

        const isPNG = pngSignature.every(
            (value, index) => bytes[index] === value
        );

        const isJPEG =
            bytes[0] === 255 &&
            bytes[1] === 216 &&
            bytes[2] === 255;

        if (!isPNG && !isJPEG) {
            throw new Error(
                "실제 PNG 또는 JPEG 이미지가 아닙니다."
            );
        }

        if (
            (isPNG && !/\.png$/i.test(file.name)) ||
            (isJPEG && !/\.jpe?g$/i.test(file.name))
        ) {
            throw new Error(
                "파일 확장자와 실제 이미지 형식이 일치하지 않습니다."
            );
        }

        return true;
    }
};
// ========================================
// 카드 5 - JSON 파일 검증
// ========================================

const JSONValidator = {

    async validate(file) {

        // 1. 파일 선택 여부 검사
        if (!file) {
            throw new Error(
                "선택된 JSON 파일이 없습니다."
            );
        }

        // 2. 파일 확장자 검사
        if (!/\.json$/i.test(file.name)) {
            throw new Error(
                "JSON 파일만 가져올 수 있습니다."
            );
        }

        // 3. 파일 크기 검사 (30MB)
        const maxSize = 30 * 1024 * 1024;

        if (file.size > maxSize) {
            throw new Error(
                "JSON 파일은 30MB 이하만 사용할 수 있습니다."
            );
        }

        // 4. JSON 문법 검사
        let data;

        try {
            const content = await file.text();
            data = JSON.parse(content);

        } catch (error) {
            throw new Error(
                "JSON 문법 오류가 있습니다."
            );
        }

        // 5. JSON 데이터 구조 검사
        if (
            !data ||
            typeof data !== "object" ||
            Array.isArray(data)
        ) {
            throw new Error(
                "올바른 JSON 데이터 구조가 아닙니다."
            );
        }

        // 6. 필수 항목 검사
        const requiredFields = [
            "version",
            "aspectRatio",
            "state",
            "imageData"
        ];

        for (const field of requiredFields) {

            if (!Object.hasOwn(data, field)) {
                throw new Error(
                    `필수 항목이 누락되었습니다: ${field}`
                );
            }
        }

        // 7. 버전 검사
        if (data.version !== 1) {
            throw new Error(
                "지원하지 않는 JSON 버전입니다."
            );
        }

        // 8. 화면비 검사
        const allowedRatios = [
            "1:1",
            "4:5",
            "9:16"
        ];

        if (!allowedRatios.includes(data.aspectRatio)) {
            throw new Error(
                "지원하지 않는 화면비입니다."
            );
        }

        // 9. 편집 설정 검사
        const state = data.state;

        if (
            !state ||
            typeof state !== "object" ||
            Array.isArray(state)
        ) {
            throw new Error(
                "편집 설정이 올바르지 않습니다."
            );
        }

        const requiredStateFields = [
            "text",
            "fontSize",
            "fontColor",
            "positionX",
            "positionY"
        ];

        for (const field of requiredStateFields) {

            if (!Object.hasOwn(state, field)) {
                throw new Error(
                    `필수 편집 항목이 누락되었습니다: ${field}`
                );
            }
        }

        // 10. 문구 검사
        if (typeof state.text !== "string") {
            throw new Error(
                "문구 데이터가 올바르지 않습니다."
            );
        }

        // 11. 글자 크기 검사
        if (
            !Number.isInteger(state.fontSize) ||
            state.fontSize < 16 ||
            state.fontSize > 160
        ) {
            throw new Error(
                "글자 크기 설정이 올바르지 않습니다."
            );
        }

        // 12. 글자 색상 검사
        if (
            typeof state.fontColor !== "string" ||
            !/^#[0-9a-fA-F]{6}$/.test(state.fontColor)
        ) {
            throw new Error(
                "글자 색상 설정이 올바르지 않습니다."
            );
        }

        // 13. 문구 위치 검사
        for (const key of ["positionX", "positionY"]) {

            if (
                !Number.isFinite(state[key]) ||
                state[key] < 0 ||
                state[key] > 100
            ) {
                throw new Error(
                    "문구 위치 설정이 올바르지 않습니다."
                );
            }
        }

        // 14. 이미지 데이터 검사
        if (data.imageData !== null) {

            if (
                typeof data.imageData !== "string" ||
                !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(
                    data.imageData
                )
            ) {
                throw new Error(
                    "이미지 데이터 형식이 올바르지 않습니다."
                );
            }
        }

        // 15. 검증된 데이터만 반환
        return {
            version: data.version,
            aspectRatio: data.aspectRatio,
            imageData: data.imageData,

            state: {
                text: state.text,
                fontSize: state.fontSize,
                fontColor: state.fontColor,
                positionX: state.positionX,
                positionY: state.positionY
            }
        };
    }
};