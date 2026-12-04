"use strict";

/* =========================================================
   FILESHRINK
   Browser-based JPG/JPEG compressor
   ========================================================= */

const singleFileInput = document.getElementById("singleFileInput");
const multipleFileInput = document.getElementById("multipleFileInput");
const fileButtons = document.querySelector(".file-buttons");
const chooseAnotherButton = document.getElementById("chooseAnotherButton");
const fileName = document.getElementById("fileName");
const uploadBox = document.getElementById("uploadBox");
const previewContainer = document.getElementById("previewContainer");
const preview = document.getElementById("preview");

const controls = document.getElementById("controls");
const quality = document.getElementById("quality");
const qualityValue = document.getElementById("qualityValue");
const targetSize = document.getElementById("targetSize");
const compressButton = document.getElementById("compressButton");

const result = document.getElementById("result");
const originalSize = document.getElementById("originalSize");
const compressedSize = document.getElementById("compressedSize");
const savedPercent = document.getElementById("savedPercent");
const status = document.getElementById("status");

const downloadButton = document.getElementById("downloadButton");
const downloadList = document.getElementById("downloadList");
const individualResults = document.getElementById("individualResults");
const resetButton = document.getElementById("resetButton");

let selectedFiles = [];
let compressedResults = [];

let previewURL = null;
let downloadURL = null;

let comparisonOriginalURL = null;
let comparisonCompressedURL = null;

let batchDownloadURLs = [];

let currentPage = 1;
const RESULTS_PER_PAGE = 5;

let isCompressing = false;

const DEFAULT_QUALITY = 70;
const MIN_QUALITY = 0.05;
const MAX_WIDTH = 2400;
const MAX_HEIGHT = 2400;
const TARGET_SEARCH_ITERATIONS = 10;


/* =========================================================
   INITIALIZATION
   ========================================================= */

initializeUI();

function initializeUI() {
    if (quality) {
        quality.value = DEFAULT_QUALITY;
    }

    if (qualityValue) {
        qualityValue.textContent = DEFAULT_QUALITY + "%";
    }

    if (targetSize) {
        targetSize.value = "";
    }

    if (previewContainer) {
        previewContainer.style.display = "none";
    }

    if (controls) {
        controls.style.display = "none";
    }

    if (result) {
        result.style.display = "none";
    }

    if (chooseAnotherButton) {
        chooseAnotherButton.style.display = "none";
    }

    if (downloadButton) {
        downloadButton.style.display = "none";
    }

    if (resetButton) {
        resetButton.style.display = "none";
    }

    if (fileName) {
        fileName.textContent = "";
    }

    if (status) {
        status.textContent = "";
    }
}


/* =========================================================
   FILE INPUTS
   ========================================================= */

if (singleFileInput) {
    singleFileInput.addEventListener("change", () => {
        const files = Array.from(singleFileInput.files || []);

        if (files.length > 0) {
            handleFiles(files);
        }
    });
}

if (multipleFileInput) {
    multipleFileInput.addEventListener("change", () => {
        const files = Array.from(multipleFileInput.files || []);

        if (files.length > 0) {
            handleFiles(files);
        }
    });
}


/* =========================================================
   DRAG & DROP
   ========================================================= */

if (uploadBox) {
    ["dragenter", "dragover"].forEach(eventName => {
        uploadBox.addEventListener(eventName, event => {
            event.preventDefault();
            event.stopPropagation();

            uploadBox.classList.add("drag-over");
        });
    });

    ["dragleave", "drop"].forEach(eventName => {
        uploadBox.addEventListener(eventName, event => {
            event.preventDefault();
            event.stopPropagation();

            uploadBox.classList.remove("drag-over");
        });
    });

    uploadBox.addEventListener("drop", event => {
        const files = Array.from(event.dataTransfer.files || []);

        if (files.length > 0) {
            handleFiles(files);
        }
    });
}


/* =========================================================
   CHOOSE ANOTHER
   ========================================================= */

if (chooseAnotherButton) {
    chooseAnotherButton.addEventListener("click", () => {
        resetFileShrink();
    });
}
// ========================================
// RESET BUTTON
// ========================================

if (resetButton) {

    resetButton.addEventListener(
        "click",
        function () {
console.log("BOTTOM RESET BUTTON CLICKED");
            resetFileShrink();
        }
    );
}


/* =========================================================
   QUALITY SLIDER
   ========================================================= */

if (quality) {
    quality.addEventListener("input", () => {
        if (qualityValue) {
            qualityValue.textContent = quality.value + "%";
        }
    });
}


/* =========================================================
   HANDLE FILES
   ========================================================= */

function handleFiles(files) {
    if (!Array.isArray(files) || files.length === 0) {
        return;
    }

    if (isCompressing) {
        return;
    }

    const jpgFiles = files.filter(file => isJpegFile(file));

    if (jpgFiles.length === 0) {
        selectedFiles = [];

        if (fileName) {
            fileName.textContent = "Please select JPG images.";
        }

        if (status) {
            status.textContent =
                "Only JPG and JPEG images are supported.";
        }

        return;
    }

    selectedFiles = jpgFiles;

    clearResultsOnly();
    removeSingleImageComparison();

    if (compressButton) {
        compressButton.textContent =
            selectedFiles.length === 1
                ? "Compress Image"
                : "Compress Images";

        compressButton.disabled = false;
    }

    if (fileButtons) {
        fileButtons.style.display = "none";
    }

    if (chooseAnotherButton) {
        chooseAnotherButton.style.display = "inline-block";
    }

    if (fileName) {
        if (jpgFiles.length === 1) {
            fileName.textContent =
                `${jpgFiles[0].name} • ${formatSize(jpgFiles[0].size)}`;
        } else {
            fileName.textContent =
                `${jpgFiles.length} JPG images selected`;
        }
    }

    revokePreviewURL();

    previewURL = URL.createObjectURL(jpgFiles[0]);

    if (preview) {
        preview.src = previewURL;
        preview.alt =
            jpgFiles.length === 1
                ? "Selected JPG image preview"
                : "Preview of selected JPG images";
    }

    if (previewContainer) {
        previewContainer.style.display = "block";
    }

    if (controls) {
        controls.style.display = "block";
    }

    if (result) {
        result.style.display = "none";
    }

    if (quality) {
        quality.value = DEFAULT_QUALITY;
    }

    if (qualityValue) {
        qualityValue.textContent = DEFAULT_QUALITY + "%";
    }

    if (targetSize) {
        targetSize.value = "";
    }

    if (status) {
        status.textContent = "";
    }
}


/* =========================================================
   JPG VALIDATION
   ========================================================= */

function isJpegFile(file) {
    if (!file) {
        return false;
    }

    const name = String(file.name || "").toLowerCase();

    return (
        file.type === "image/jpeg" ||
        name.endsWith(".jpg") ||
        name.endsWith(".jpeg")
    );
}


/* =========================================================
   COMPRESS BUTTON
   ========================================================= */

if (compressButton) {
    compressButton.addEventListener("click", async () => {
        if (isCompressing) {
            return;
        }

        if (selectedFiles.length === 0) {
            if (status) {
                status.textContent =
                    "Please select at least one JPG image.";
            }

            return;
        }

        isCompressing = true;

        compressButton.disabled = true;
        compressButton.textContent = "Compressing...";

        if (result) {
            result.style.display = "block";
        }

        if (status) {
            status.textContent =
                `Compressing ${selectedFiles.length} image${
                    selectedFiles.length === 1 ? "" : "s"
                }...`;
        }

        try {
            await compressAllImages();
        } catch (error) {
            console.error("Compression failed:", error);

            if (status) {
                status.textContent =
                    "Something went wrong while compressing the image.";
            }
        } finally {
            isCompressing = false;

            compressButton.disabled = false;

            compressButton.textContent =
                selectedFiles.length === 1
                    ? "Compress Image"
                    : "Compress Images";
        }
    });
}


/* =========================================================
   COMPRESS ALL
   ========================================================= */

async function compressAllImages() {
    const results = [];

    for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];

        if (status) {
            status.textContent =
                `Compressing image ${i + 1} of ${selectedFiles.length}...`;
        }

        const compressed = await compressImage(file);

        results.push({
            file: file,
            blob: compressed.blob,
            quality: compressed.quality,
            width: compressed.width,
            height: compressed.height
        });

        await yieldToBrowser();
    }

    showResults(results);
}


/* =========================================================
   COMPRESS SINGLE IMAGE
   ========================================================= */

async function compressImage(file) {
    const image = await loadImage(file);

    let width = image.naturalWidth;
    let height = image.naturalHeight;

    const scale = Math.min(
        1,
        MAX_WIDTH / width,
        MAX_HEIGHT / height
    );

    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));

    const requestedTarget =
        targetSize && targetSize.value
            ? Number(targetSize.value)
            : 0;

    if (requestedTarget > 0) {
        const targetBytes = requestedTarget * 1024;

        const targetResult = await compressToTarget(
            image,
            width,
            height,
            targetBytes
        );

        return targetResult;
    }

    const qualityPercent =
        quality
            ? Number(quality.value)
            : DEFAULT_QUALITY;

    const jpegQuality =
        Math.max(
            MIN_QUALITY,
            Math.min(1, qualityPercent / 100)
        );

    const blob = await canvasToJpeg(
        image,
        width,
        height,
        jpegQuality
    );

    return {
        blob,
        quality: jpegQuality,
        width,
        height
    };
}


/* =========================================================
   TARGET SIZE COMPRESSION
   ========================================================= */

async function compressToTarget(
    image,
    width,
    height,
    targetBytes
) {
    let low = MIN_QUALITY;
    let high = 1;

    let bestBlob = null;
    let bestQuality = low;

    for (
        let i = 0;
        i < TARGET_SEARCH_ITERATIONS;
        i++
    ) {
        const currentQuality =
            (low + high) / 2;

        const blob = await canvasToJpeg(
            image,
            width,
            height,
            currentQuality
        );

        if (!bestBlob) {
            bestBlob = blob;
            bestQuality = currentQuality;
        }

        const bestDifference =
            Math.abs(bestBlob.size - targetBytes);

        const currentDifference =
            Math.abs(blob.size - targetBytes);

        if (currentDifference < bestDifference) {
            bestBlob = blob;
            bestQuality = currentQuality;
        }

        if (blob.size > targetBytes) {
            high = currentQuality;
        } else {
            low = currentQuality;
        }

        await yieldToBrowser();
    }

    /*
     * If even the lowest quality is still larger than the
     * requested target, try progressively smaller dimensions.
     */
    if (bestBlob && bestBlob.size > targetBytes) {
        let currentWidth = width;
        let currentHeight = height;

        for (let i = 0; i < 5; i++) {
            currentWidth =
                Math.max(
                    320,
                    Math.round(currentWidth * 0.85)
                );

            currentHeight =
                Math.max(
                    320,
                    Math.round(currentHeight * 0.85)
                );

            const blob = await canvasToJpeg(
                image,
                currentWidth,
                currentHeight,
                MIN_QUALITY
            );

            if (blob.size <= targetBytes) {
                bestBlob = blob;
                bestQuality = MIN_QUALITY;
                width = currentWidth;
                height = currentHeight;
                break;
            }

            if (blob.size < bestBlob.size) {
                bestBlob = blob;
                bestQuality = MIN_QUALITY;
                width = currentWidth;
                height = currentHeight;
            }

            await yieldToBrowser();
        }
    }

    return {
        blob: bestBlob,
        quality: bestQuality,
        width,
        height
    };
}


/* =========================================================
   LOAD IMAGE
   ========================================================= */

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            URL.revokeObjectURL(url);
            resolve(image);
        };

        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Could not load image."));
        };

        image.src = url;
    });
}


/* =========================================================
   CANVAS → JPEG
   ========================================================= */

function canvasToJpeg(
    image,
    width,
    height,
    jpegQuality
) {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement("canvas");

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
            reject(
                new Error("Could not create canvas context.")
            );
            return;
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(
            0,
            0,
            width,
            height
        );

        ctx.drawImage(
            image,
            0,
            0,
            width,
            height
        );

        canvas.toBlob(
            blob => {
                if (!blob) {
                    reject(
                        new Error(
                            "Could not create compressed JPG."
                        )
                    );
                    return;
                }

                resolve(blob);
            },
            "image/jpeg",
            jpegQuality
        );
    });
}


/* =========================================================
   SHOW RESULTS
   ========================================================= */

function showResults(results) {
    if (
        !Array.isArray(results) ||
        results.length === 0
    ) {
        return;
    }

    compressedResults = results;
    currentPage = 1;

    if (downloadList) {
        downloadList.innerHTML = "";
    }

    if (individualResults) {
        individualResults.innerHTML = "";
    }

    if (results.length === 1) {
        hideBatchUI();
        showSingleImageComparison(results[0]);
    } else {
        removeSingleImageComparison();
        createBatchUI();
        renderBatchPage();
    }

    createDownloadButtons(results);

    if (result) {
        result.style.display = "block";
    }

    if (resetButton) {
        resetButton.style.display = "block";
    }

    if (status) {
        status.textContent =
            `${results.length} image${
                results.length === 1 ? "" : "s"
            } compressed successfully.`;
    }
}


/* =========================================================
   SINGLE IMAGE COMPARISON
   ========================================================= */

function showSingleImageComparison(item) {
    if (!result || !item) {
        return;
    }

    removeSingleImageComparison();

    let container =
        document.getElementById("comparisonContainer");

    if (!container) {
        container =
            document.createElement("div");

        container.id =
            "comparisonContainer";

        result.prepend(container);
    }

    comparisonOriginalURL =
        URL.createObjectURL(item.file);

    comparisonCompressedURL =
        URL.createObjectURL(item.blob);

    const saved =
        calculateSavedPercent(
            item.file.size,
            item.blob.size
        );

    container.innerHTML = `
        <div class="comparison-title">
            <h3>Compression complete</h3>
        </div>

        <div class="comparison-grid">

            <div class="comparison-card">
                <div class="comparison-label">
                    Before
                </div>

                <div class="comparison-image-wrap">
                    <img
                        class="comparison-image"
                        src="${comparisonOriginalURL}"
                        alt="Original image"
                    >
                </div>

                <div class="comparison-size">
                    ${formatSize(item.file.size)}
                </div>
            </div>

            <div class="comparison-card">
                <div class="comparison-label">
                    After
                </div>

                <div class="comparison-image-wrap">
                    <img
                        class="comparison-image"
                        src="${comparisonCompressedURL}"
                        alt="Compressed image"
                    >
                </div>

                <div class="comparison-size">
                    ${formatSize(item.blob.size)}
                </div>
            </div>

        </div>

        <div class="comparison-saved">
            ${saved.toFixed(1)}% smaller
        </div>
    `;
}


function removeSingleImageComparison() {
    const container =
        document.getElementById(
            "comparisonContainer"
        );

    if (container) {
        container.innerHTML = "";
    }

    if (comparisonOriginalURL) {
        URL.revokeObjectURL(
            comparisonOriginalURL
        );

        comparisonOriginalURL = null;
    }

    if (comparisonCompressedURL) {
        URL.revokeObjectURL(
            comparisonCompressedURL
        );

        comparisonCompressedURL = null;
    }
}


/* =========================================================
   CREATE DOWNLOAD BUTTONS
   ========================================================= */

function createDownloadButtons(results) {
    if (!downloadButton) {
        return;
    }

    revokeDownloadURL();
    clearBatchDownloadURLs();

    if (results.length === 1) {
        const item = results[0];

        downloadURL =
            URL.createObjectURL(item.blob);

        downloadButton.href =
            downloadURL;

        downloadButton.download =
            createOutputFilename(
                item.file.name
            );

        downloadButton.textContent =
            "Download Compressed JPG";

        downloadButton.style.display =
            "inline-block";

        downloadButton.onclick = null;

        updateStats(item);

        return;
    }

    downloadButton.style.display =
        "inline-block";

    downloadButton.textContent =
        "Download All as ZIP";

    downloadButton.href =
        "#";

    downloadButton.removeAttribute(
        "download"
    );

    downloadButton.onclick = async event => {
        event.preventDefault();

        await downloadBatchAsZip(
            results
        );
    };

    if (originalSize) {
        const totalOriginal =
            results.reduce(
                (sum, item) =>
                    sum + item.file.size,
                0
            );

        originalSize.textContent =
            formatSize(totalOriginal);
    }

    if (compressedSize) {
        const totalCompressed =
            results.reduce(
                (sum, item) =>
                    sum + item.blob.size,
                0
            );

        compressedSize.textContent =
            formatSize(totalCompressed);
    }

    if (savedPercent) {
        const totalOriginal =
            results.reduce(
                (sum, item) =>
                    sum + item.file.size,
                0
            );

        const totalCompressed =
            results.reduce(
                (sum, item) =>
                    sum + item.blob.size,
                0
            );

        savedPercent.textContent =
            calculateSavedPercent(
                totalOriginal,
                totalCompressed
            ).toFixed(1) + "%";
    }
}


/* =========================================================
   UPDATE SINGLE STATS
   ========================================================= */

function updateStats(item) {
    if (originalSize) {
        originalSize.textContent =
            formatSize(item.file.size);
    }

    if (compressedSize) {
        compressedSize.textContent =
            formatSize(item.blob.size);
    }

    if (savedPercent) {
        savedPercent.textContent =
            calculateSavedPercent(
                item.file.size,
                item.blob.size
            ).toFixed(1) + "%";
    }
}


/* =========================================================
   CREATE BATCH UI
   ========================================================= */

function createBatchUI() {
    if (!individualResults) {
        return;
    }

    individualResults.innerHTML = `
        <div class="batch-header">
            <strong>Compressed Images</strong>
            <span>
                ${compressedResults.length} files
            </span>
        </div>
    `;
}


/* =========================================================
   RENDER BATCH PAGE
   ========================================================= */

function renderBatchPage() {
    if (!individualResults) {
        return;
    }

    const header =
        individualResults.querySelector(
            ".batch-header"
        );

    individualResults.innerHTML = "";

    if (header) {
        individualResults.appendChild(
            header
        );
    }

    const start =
        (currentPage - 1) *
        RESULTS_PER_PAGE;

    const end =
        Math.min(
            start + RESULTS_PER_PAGE,
            compressedResults.length
        );

    for (
        let i = start;
        i < end;
        i++
    ) {
        const item =
            compressedResults[i];

        const card =
            document.createElement("div");

        card.className =
            "individual-result";

        const saved =
            calculateSavedPercent(
                item.file.size,
                item.blob.size
            );

        const downloadURL =
            URL.createObjectURL(
                item.blob
            );

        batchDownloadURLs.push(
            downloadURL
        );

        card.innerHTML = `
            <strong>
                ${escapeHtml(item.file.name)}
            </strong>

            <div class="individual-stats">

                <span>
                    Original<br>
                    ${formatSize(item.file.size)}
                </span>

                <span>
                    Compressed<br>
                    ${formatSize(item.blob.size)}
                </span>

                <span>
                    Saved<br>
                    ${saved.toFixed(1)}%
                </span>

            </div>

            <a
                class="extra-download"
                href="${downloadURL}"
                download="${escapeHtml(
                    createOutputFilename(item.file.name)
                )}"
            >
                Download
            </a>
        `;

        individualResults.appendChild(
            card
        );
    }

    const totalPages =
        Math.ceil(
            compressedResults.length /
            RESULTS_PER_PAGE
        );

    if (totalPages > 1) {
        const navigation =
            document.createElement("div");

        navigation.className =
            "batch-navigation";

        const previous =
            document.createElement("button");

        previous.type = "button";
        previous.textContent = "Previous";
        previous.disabled =
            currentPage === 1;

        previous.addEventListener(
            "click",
            () => {
                if (currentPage > 1) {
                    currentPage--;
                    renderBatchPage();
                }
            }
        );

        const pageInfo =
            document.createElement("button");

        pageInfo.type = "button";
        pageInfo.disabled = true;

        pageInfo.textContent =
            `Page ${currentPage} of ${totalPages}`;

        const next =
            document.createElement("button");

        next.type = "button";
        next.textContent = "Next";

        next.disabled =
            currentPage === totalPages;

        next.addEventListener(
            "click",
            () => {
                if (
                    currentPage <
                    totalPages
                ) {
                    currentPage++;
                    renderBatchPage();
                }
            }
        );

        navigation.appendChild(previous);
        navigation.appendChild(pageInfo);
        navigation.appendChild(next);

        individualResults.appendChild(
            navigation
        );
    }
}


/* =========================================================
   DOWNLOAD BATCH AS ZIP
   ========================================================= */

async function downloadBatchAsZip(results) {
    if (!results || results.length === 0) {
        return;
    }

    if (downloadButton) {
        downloadButton.disabled = true;
        downloadButton.textContent =
            "Preparing ZIP...";
    }

    try {
        const JSZipClass =
            await loadJSZip();

        const zip =
            new JSZipClass();

        results.forEach((item, index) => {
            zip.file(
                createOutputFilename(
                    item.file.name,
                    index
                ),
                item.blob
            );
        });

        if (status) {
            status.textContent =
                "Creating ZIP file...";
        }

        const zipBlob =
            await zip.generateAsync({
                type: "blob"
            });

        downloadBlob(
            zipBlob,
            "FileShrink-compressed-images.zip"
        );

        if (status) {
            status.textContent =
                `${results.length} images compressed successfully. ZIP download started.`;
        }

    } catch (error) {
        console.error(
            "ZIP creation failed:",
            error
        );

        if (status) {
            status.textContent =
                "Could not create ZIP. Please try again.";
        }

    } finally {
        if (downloadButton) {
            downloadButton.disabled = false;
            downloadButton.textContent =
                "Download All as ZIP";
        }
    }
}


/* =========================================================
   LOAD JSZIP WHEN NEEDED
   ========================================================= */

function loadJSZip() {
    return new Promise((resolve, reject) => {

        if (window.JSZip) {
            resolve(window.JSZip);
            return;
        }

        const existing =
            document.querySelector(
                'script[data-fileshrink-jszip]'
            );

        if (existing) {
            existing.addEventListener(
                "load",
                () => resolve(window.JSZip)
            );

            existing.addEventListener(
                "error",
                () => reject(
                    new Error(
                        "Could not load JSZip."
                    )
                )
            );

            return;
        }

        const script =
            document.createElement("script");

        script.src =
            "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";

        script.async = true;

        script.dataset.fileshrinkJszip =
            "true";

        script.onload = () => {
            if (window.JSZip) {
                resolve(window.JSZip);
            } else {
                reject(
                    new Error(
                        "JSZip loaded incorrectly."
                    )
                );
            }
        };

        script.onerror = () => {
            reject(
                new Error(
                    "Could not load JSZip."
                )
            );
        };

        document.head.appendChild(
            script
        );
    });
}


/* =========================================================
   DOWNLOAD BLOB
   ========================================================= */

function downloadBlob(blob, filename) {
    const url =
        URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}


/* =========================================================
   OUTPUT FILENAME
   ========================================================= */

function createOutputFilename(
    originalName,
    index = null
) {
    const name =
        String(originalName || "image");

    const dot =
        name.lastIndexOf(".");

    const base =
        dot > 0
            ? name.slice(0, dot)
            : name;

    if (index !== null) {
        return `${base}-compressed-${index + 1}.jpg`;
    }

    return `${base}-compressed.jpg`;
}


/* =========================================================
   HIDE BATCH UI
   ========================================================= */

function hideBatchUI() {
    if (individualResults) {
        individualResults.innerHTML = "";
    }
}


/* =========================================================
   CLEAR RESULTS
   ========================================================= */

function clearResultsOnly() {
    compressedResults = [];
    currentPage = 1;

    clearBatchDownloadURLs();
    revokeDownloadURL();

    if (downloadList) {
        downloadList.innerHTML = "";
    }

    if (individualResults) {
        individualResults.innerHTML = "";
    }

    if (downloadButton) {
        downloadButton.style.display = "none";
        downloadButton.textContent =
            "Download Compressed JPG";

        downloadButton.href = "#";

        downloadButton.removeAttribute(
            "download"
        );

        downloadButton.onclick = null;
    }

    if (resetButton) {
        resetButton.style.display = "none";
    }
}


/* =========================================================
   CLEAR BATCH URLS
   ========================================================= */

function clearBatchDownloadURLs() {
    batchDownloadURLs.forEach(url => {
        try {
            URL.revokeObjectURL(url);
        } catch (error) {
            console.warn(
                "Could not revoke batch URL:",
                error
            );
        }
    });

    batchDownloadURLs = [];
}


/* =========================================================
   RESET FILESHRINK
   ========================================================= */

function resetFileShrink() {
    if (isCompressing) {
        return;
    }

    removeSingleImageComparison();

    selectedFiles = [];
    compressedResults = [];
    currentPage = 1;

    if (singleFileInput) {
        singleFileInput.value = "";
    }

    if (multipleFileInput) {
        multipleFileInput.value = "";
    }

    if (fileButtons) {
        fileButtons.style.display = "flex";
    }

    if (chooseAnotherButton) {
        chooseAnotherButton.style.display = "none";
    }

    if (previewContainer) {
        previewContainer.style.display = "none";
    }

    if (controls) {
        controls.style.display = "none";
    }

    if (result) {
        result.style.display = "none";
    }

    if (fileName) {
        fileName.textContent = "";
    }

    if (status) {
        status.textContent = "";
    }

    if (compressButton) {
        compressButton.disabled = false;
        compressButton.textContent =
            "Compress Image";
    }

    if (quality) {
        quality.value = DEFAULT_QUALITY;
    }

    if (qualityValue) {
        qualityValue.textContent =
            DEFAULT_QUALITY + "%";
    }

    if (targetSize) {
        targetSize.value = "";
    }

    if (downloadList) {
        downloadList.innerHTML = "";
    }

    if (individualResults) {
        individualResults.innerHTML = "";
    }

    if (downloadButton) {
        downloadButton.style.display = "none";
        downloadButton.disabled = false;
        downloadButton.textContent =
            "Download Compressed JPG";
        downloadButton.href = "#";

        downloadButton.removeAttribute(
            "download"
        );

        downloadButton.onclick = null;
    }

    if (resetButton) {
        resetButton.style.display = "none";
    }

    revokePreviewURL();
    revokeDownloadURL();
    clearBatchDownloadURLs();

    if (preview) {
        preview.src = "";
        preview.alt =
            "Selected image preview";
    }
    if (uploadBox) {
        uploadBox.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
    if (uploadBox) {
        uploadBox.classList.remove(
            "drag-over"
        );
    }
}


/* =========================================================
   REVOKE PREVIEW URL
   ========================================================= */

function revokePreviewURL() {
    if (!previewURL) {
        return;
    }

    try {
        URL.revokeObjectURL(previewURL);
    } catch (error) {
        console.warn(
            "Could not revoke preview URL:",
            error
        );
    }

    previewURL = null;
}


/* =========================================================
   REVOKE DOWNLOAD URL
   ========================================================= */

function revokeDownloadURL() {
    if (!downloadURL) {
        return;
    }

    try {
        URL.revokeObjectURL(downloadURL);
    } catch (error) {
        console.warn(
            "Could not revoke download URL:",
            error
        );
    }

    downloadURL = null;
}


/* =========================================================
   CALCULATE SAVED PERCENT
   ========================================================= */

function calculateSavedPercent(
    originalBytes,
    compressedBytes
) {
    if (
        !originalBytes ||
        originalBytes <= 0
    ) {
        return 0;
    }

    if (
        compressedBytes >= originalBytes
    ) {
        return 0;
    }

    return (
        (
            originalBytes -
            compressedBytes
        ) /
        originalBytes
    ) * 100;
}


/* =========================================================
   FORMAT SIZE
   ========================================================= */

function formatSize(bytes) {
    if (!Number.isFinite(bytes)) {
        return "0 B";
    }

    if (bytes < 1024) {
        return (
            Math.round(bytes) +
            " B"
        );
    }

    if (bytes < 1024 * 1024) {
        return (
            bytes / 1024
        ).toFixed(1) + " KB";
    }

    return (
        bytes /
        (1024 * 1024)
    ).toFixed(2) + " MB";
}


/* =========================================================
   ESCAPE HTML
   ========================================================= */

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* =========================================================
   YIELD TO BROWSER
   ========================================================= */

function yieldToBrowser() {
    return new Promise(resolve => {
        setTimeout(resolve, 0);
    });
}
// --- RENDER BATCH RESULTS CARDS ---
function renderBatchResults(compressedFilesArray) {
    const batchContainer = document.getElementById('batchResultContainer');
    const batchItemList = document.getElementById('batchItemList');
    const savedBadge = document.getElementById('savedBadge');
    const singleComparisonGrid = document.getElementById('singleComparison');

    if (compressedFilesArray && compressedFilesArray.length > 1) {
        // Hide single view elements
        if (savedBadge) savedBadge.style.display = 'none';
        if (singleComparisonGrid) singleComparisonGrid.style.display = 'none';
        
        // Show the batch scrollable box
        if (batchContainer) batchContainer.style.display = 'block';
        if (batchItemList) {
            batchItemList.innerHTML = ''; // Clear previous items

            compressedFilesArray.forEach(fileObj => {
                const itemCard = document.createElement('div');
                itemCard.className = 'batch-item';
                
                itemCard.innerHTML = `
                    <div class="batch-item-info">
                        <div class="batch-item-name" title="${fileObj.name}">${fileObj.name}</div>
                        <div class="batch-item-sizes">
                            <span>${fileObj.originalSizeFormatted}</span> ➔ <strong>${fileObj.compressedSizeFormatted}</strong>
                        </div>
                    </div>
                    <a href="${fileObj.url}" download="${fileObj.name}" class="batch-item-download">Download</a>
                `;
                
                batchItemList.appendChild(itemCard);
            });
        }
    } else {
        // Single image mode fallback
        if (batchContainer) batchContainer.style.display = 'none';
        if (singleComparisonGrid) singleComparisonGrid.style.display = 'grid';
        if (savedBadge) savedBadge.style.display = 'inline-block';
    }
}