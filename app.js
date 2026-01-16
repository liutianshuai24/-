/**
 * 儿童识字小报生成器 - 前端交互逻辑
 */

// DOM 元素
const posterForm = document.getElementById('posterForm');
const sceneInput = document.getElementById('scene');
const titleInput = document.getElementById('title');
const generateBtn = document.getElementById('generateBtn');
const progressSection = document.getElementById('progressSection');
const resultSection = document.getElementById('resultSection');
const errorSection = document.getElementById('errorSection');
const progressTitle = document.getElementById('progressTitle');
const progressMessage = document.getElementById('progressMessage');
const progressFill = document.getElementById('progressFill');
const resultImage = document.getElementById('resultImage');
const downloadLink = document.getElementById('downloadLink');
const regenerateBtn = document.getElementById('regenerateBtn');
const vocabularyDisplay = document.getElementById('vocabularyDisplay');
const errorMessage = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');

// API 配置相关
const apiConfigToggle = document.getElementById('apiConfigToggle');
const apiConfigContent = document.getElementById('apiConfigContent');
const nanoBananaKeyInput = document.getElementById('nanoBananaKey');
const toggleIcon = document.querySelector('.toggle-icon');

// API 基础 URL
const API_BASE_URL = '/api/poster';

// 当前表单数据（用于重试）
let currentFormData = null;

// LocalStorage 键名
const STORAGE_KEYS = {
    NANO_BANANA_KEY: 'nano_banana_api_key'
};

// 进度状态
const progressStates = [
    { step: 1, title: '正在准备词汇...', message: '根据场景匹配识字词汇' },
    { step: 2, title: '正在构建提示词...', message: '生成AI绘图指令' },
    { step: 3, title: '正在创建AI任务...', message: '提交到Nano Banana Pro' },
    { step: 4, title: 'AI正在绘制中...', message: '预计需要30-60秒，请耐心等待' },
    { step: 5, title: '即将完成...', message: '正在处理最终结果' }
];

// 初始化
function init() {
    loadApiKeys();
    setupEventListeners();
}

// 加载保存的 API Key
function loadApiKeys() {
    const savedNanoKey = localStorage.getItem(STORAGE_KEYS.NANO_BANANA_KEY);
    if (savedNanoKey) {
        nanoBananaKeyInput.value = savedNanoKey;
    }
}

// 保存 API Key
function saveApiKeys() {
    localStorage.setItem(STORAGE_KEYS.NANO_BANANA_KEY, nanoBananaKeyInput.value);
}

// 获取当前的 API Key
function getApiKey() {
    return nanoBananaKeyInput.value.trim();
}

// 设置事件监听
function setupEventListeners() {
    // API 配置切换
    apiConfigToggle.addEventListener('click', () => {
        const isHidden = apiConfigContent.style.display === 'none';
        apiConfigContent.style.display = isHidden ? 'block' : 'none';
        toggleIcon.classList.toggle('open', isHidden);
    });

    // API Key 输入时自动保存
    nanoBananaKeyInput.addEventListener('input', saveApiKeys);

    // 表单提交
    posterForm.addEventListener('submit', handleFormSubmit);

    // 建议标签点击
    document.querySelectorAll('.suggestion-tag').forEach(tag => {
        tag.addEventListener('click', function() {
            const value = this.dataset.value;
            const parentGroup = this.closest('.form-group');
            const input = parentGroup.querySelector('input');
            input.value = value;
            input.focus();
        });
    });

    // 重新生成按钮
    regenerateBtn.addEventListener('click', () => {
        resetForm();
        sceneInput.focus();
    });

    // 重试按钮
    retryBtn.addEventListener('click', () => {
        if (currentFormData) {
            handleGenerate(currentFormData.scene, currentFormData.title);
        }
    });
}

// 处理表单提交
async function handleFormSubmit(e) {
    e.preventDefault();

    const scene = sceneInput.value.trim();
    const title = titleInput.value.trim();
    const apiKey = getApiKey();

    if (!scene || !title) {
        showError('请填写场景和标题');
        return;
    }

    // 检查 API Key
    if (!apiKey) {
        showError('请先在「API 设置」中配置 API Key');
        // 自动展开 API 设置
        apiConfigContent.style.display = 'block';
        toggleIcon.classList.add('open');
        return;
    }

    // 保存表单数据
    currentFormData = { scene, title };

    await handleGenerate(scene, title, apiKey);
}

// 处理生成请求
async function handleGenerate(scene, title, apiKey) {
    try {
        // 显示进度
        showProgress();

        // 禁用按钮
        setGeneratingState(true);

        // 模拟进度动画
        animateProgress();

        // 调用 API，只传入 nanoBananaKey
        const response = await fetch(`${API_BASE_URL}/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                scene,
                title,
                nanoBananaKey: apiKey
            })
        });

        const result = await response.json();

        if (result.success) {
            // 显示结果
            showResult(result.data);
        } else {
            showError(result.error || '生成失败，请重试');
        }

    } catch (error) {
        console.error('生成失败:', error);
        showError('网络错误: ' + error.message);
    } finally {
        setGeneratingState(false);
    }
}

// 显示进度区域
function showProgress() {
    hideAllSections();
    progressSection.style.display = 'block';

    // 重置进度
    progressFill.style.width = '0%';
    updateProgress(0);
}

// 更新进度
function updateProgress(index) {
    if (index < progressStates.length) {
        const state = progressStates[index];
        progressTitle.textContent = state.title;
        progressMessage.textContent = state.message;

        // 更新进度条
        const percentage = ((index + 1) / progressStates.length) * 100;
        progressFill.style.width = `${percentage}%`;
    }
}

// 进度动画
function animateProgress() {
    let currentIndex = 0;

    const interval = setInterval(() => {
        if (currentIndex < progressStates.length) {
            updateProgress(currentIndex);
            currentIndex++;
        } else {
            clearInterval(interval);
        }
    }, 2000); // 每2秒更新一次进度状态
}

// 显示结果
function showResult(data) {
    hideAllSections();
    resultSection.style.display = 'block';

    // 设置图片
    resultImage.src = data.imageUrl;
    downloadLink.href = data.imageUrl;

    // 显示词汇
    if (data.vocabulary) {
        displayVocabulary(data.vocabulary);
    }

    // 平滑滚动到结果
    setTimeout(() => {
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
}

// 显示词汇列表
function displayVocabulary(vocabulary) {
    const allWords = [
        ...(vocabulary.people || []),
        ...(vocabulary.items || []),
        ...(vocabulary.environment || [])
    ];

    vocabularyDisplay.innerHTML = `
        <h4>📚 本期识字词汇 (${allWords.length}个)</h4>
        <div class="vocabulary-list">
            ${allWords.map(word => `<span class="vocabulary-item">${word}</span>`).join('')}
        </div>
    `;
}

// 显示错误
function showError(message) {
    hideAllSections();
    errorSection.style.display = 'block';
    errorMessage.textContent = message;
}

// 隐藏所有区域
function hideAllSections() {
    progressSection.style.display = 'none';
    resultSection.style.display = 'none';
    errorSection.style.display = 'none';
}

// 设置生成状态
function setGeneratingState(isGenerating) {
    generateBtn.disabled = isGenerating;

    if (isGenerating) {
        generateBtn.innerHTML = '<span class="btn-icon">⏳</span><span class="btn-text">生成中...</span>';
    } else {
        generateBtn.innerHTML = '<span class="btn-icon">✨</span><span class="btn-text">生成小报</span>';
    }
}

// 重置表单
function resetForm() {
    hideAllSections();
    posterForm.reset();
    progressFill.style.width = '0%';
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);
