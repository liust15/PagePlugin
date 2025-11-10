// popup.js 智能网页文字抓取
document.addEventListener('DOMContentLoaded', function() {
    const pageTitleElement = document.getElementById('pageTitle');
	const fullPageBtn = document.getElementById('fullPageBtn');
    const selectionBtn = document.getElementById('selectionBtn');
    const previewContent = document.getElementById('previewContent');
    const copyBtn = document.getElementById('copyBtn');
	const downloadBtn = document.getElementById('downloadBtn');
    const charCount = document.getElementById('charCount');
    const lineCount = document.getElementById('lineCount');
    const elementCount = document.getElementById('elementCount');
    const previewInfo = document.getElementById('previewInfo');
    const errorMessage = document.getElementById('errorMessage');
    const elementStats = document.getElementById('elementStats');
    const sourceInfo = document.getElementById('sourceInfo');
    
    let extractedText = '';
    let pageTitle = '网页文本内容'; // 保存标题
    let extractionType = ''; // 'full' 或 'selection'
    let elementAnalysis = {};
	
	// 初始化网页标题
	initializePageTitle()
	
	// 初始化网页标题
	async function initializePageTitle() {
		try {
		  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
		  currentPageTitle = tab.title || '未命名页面';
		  const cleanTitle = cleanFileName(currentPageTitle);
		  pageTitleElement.textContent = `${cleanTitle.length > 30 ? cleanTitle.slice(0, 30) + '...' : cleanTitle}`;
		  pageTitleElement.title = currentPageTitle; // 添加完整标题提示
		} catch (error) {
		  console.error('获取网页标题失败:', error);
		  pageTitleElement.textContent = '网页: 未知页面';
		}
	}

	// 清理文件名（移除非法字符）
	function cleanFileName(filename) {
		return filename
		  .replace(/[<>:"/\\|?*]/g, '_') // 替换非法字符
		  .replace(/\s+/g, ' ')          // 合并多个空格
		  .trim()                         // 去除首尾空格
		  .substring(0, 100);            // 限制长度
	}
    
    // 初始化按钮事件
    fullPageBtn.addEventListener('click', () => extractPageText('full'));
    selectionBtn.addEventListener('click', () => extractPageText('selection'));
    copyBtn.addEventListener('click', copyTextClip);
	downloadBtn.addEventListener('click', downloadTextFile);
    
    // 提取页面文本
    function extractPageText(type) {
        extractionType = type;
        
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (tabs.length === 0) {
                showError('无法访问当前页面');
                return;
            }
            
            const tab = tabs[0];
            
            // 检查是否允许在特殊页面上运行
            if (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
                showError('无法在此类型的页面上运行扩展');
                return;
            }
            
            // 显示加载状态
            showLoading();
            
            // 根据类型执行不同的抓取脚本
            const functionName = type === 'selection' ? 'extractSelectedText' : 'extractAllText';
            
            chrome.scripting.executeScript({
                target: {tabId: tab.id},
                function: window[functionName]
            }, (results) => {
                if (chrome.runtime.lastError) {
                    showError('无法访问页面内容: ' + chrome.runtime.lastError.message);
                    return;
                }
                
                if (results && results[0] && results[0].result) {
                    const data = results[0].result;
                    
                    if (type === 'selection' && !data.hasSelection) {
                        showError('未检测到选中的文本，请先在页面上选择一些文字');
                        return;
                    }
                    
                    extractedText = data.text;
                    pageTitle = data.title;
                    elementAnalysis = data.elementAnalysis || {};
                    
                    // 更新UI
                    updateStats(extractedText, elementAnalysis);
                    displayPreview(extractedText, elementAnalysis);
                    updateSourceInfo(type, data);
                    
                    // 启用下载按钮
                    copyBtn.disabled = false;
					downloadBtn.disabled = false;
                } else {
                    showError('未能提取到文本内容');
                }
            });
        });
    }
    
    // 显示加载状态
    function showLoading() {
        previewContent.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <span>正在抓取文本内容...</span>
            </div>
        `;
        downloadBtn.disabled = true;
    }
    
    // 更新统计信息
    function updateStats(text, elementAnalysis) {
        const chars = text.length;
        const lines = text.split('\n').length;
        const elementTypes = Object.keys(elementAnalysis).length;
        
        charCount.textContent = chars.toLocaleString();
        lineCount.textContent = lines.toLocaleString();
        elementCount.textContent = elementTypes.toLocaleString();
        
        // 更新元素统计标签
        updateElementStats(elementAnalysis);
        
        previewInfo.textContent = `已加载 ${chars.toLocaleString()} 字符，来自 ${elementTypes} 种元素`;
    }
    
    // 更新元素统计标签
    function updateElementStats(elementAnalysis) {
        elementStats.innerHTML = '';
        
        Object.entries(elementAnalysis).forEach(([tagName, count]) => {
            const tag = document.createElement('div');
            tag.className = 'element-tag';
            tag.innerHTML = `
                <span>${tagName}</span>
                <span class="element-count">${count}</span>
            `;
            elementStats.appendChild(tag);
        });
    }
    
    // 显示预览内容
    function displayPreview(text, elementAnalysis) {
        // 限制预览内容长度
        const previewText = text.length > 10*1024*1024 
            ? text.substring(0, 10*1024*1024) + '\n\n... (内容过长，已截断部分内容)' 
            : text;
            
        previewContent.innerHTML = '';
        
        if (!text.trim()) {
            previewContent.innerHTML = '<div class="empty-preview">未找到可提取的文本内容</div>';
            return;
        }
        
        // 创建代码块样式的预览
        const pre = document.createElement('pre');
        pre.style.margin = '0';
        pre.style.padding = '0';
        pre.style.fontFamily = 'inherit';
        pre.style.whiteSpace = 'pre-wrap';
        pre.style.wordWrap = 'break-word';
        pre.textContent = previewText;
        
        previewContent.appendChild(pre);
    }
    
    // 更新来源信息
    function updateSourceInfo(type, data) {
        sourceInfo.style.display = 'block';
        
        if (type === 'selection') {
            sourceInfo.innerHTML = `
                <strong>选择区域抓取</strong> - 
                检测到 ${data.selectedElementTypes ? data.selectedElementTypes.length : 0} 种元素类型
                ${data.selectedElementTypes ? `: ${data.selectedElementTypes.join(', ')}` : ''}
            `;
        } else {
            sourceInfo.innerHTML = `
                <strong>全页面抓取</strong> - 
                从 ${Object.keys(data.elementAnalysis || {}).length} 种元素类型中提取文本
            `;
        }
    }
    
    // 显示错误信息
    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        previewContent.innerHTML = '<div class="empty-preview">无法加载页面内容</div>';
        downloadBtn.disabled = true;
        
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }
    
	// 复制文本到粘贴板
	function copyTextClip() {
		if (!extractedText) {
            showError('没有可下载的文本内容');
            return;
        }
		copyTextToClipboard(extractedText)
		// alert('文本内容已复制到剪贴板!');
		updateInfo('文本内容已复制到剪贴板!')
	}
	
	function copyTextToClipboard(text) {
		if (!navigator.clipboard) {
			console.error('Clipboard API not supported.');
			return;
		}

		navigator.clipboard.writeText(text).then(function() {
			console.log('Text copied to clipboard successfully');
		}).catch(function(error) {
			console.error('Failed to copy: ', error);
		});
	}
	
    // 更新信息
    function updateInfo(text) {
        sourceInfo.style.display = 'block';
        sourceInfo.innerHTML = text;
    }
	
    // 下载文本文件
    function downloadTextFile() {
        if (!extractedText) {
            showError('没有可下载的文本内容');
            return;
        }
        
        const typeSuffix = extractionType === 'selection' ? '_选中内容' : '_全文';
        const filename = pageTitle.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_') + typeSuffix + '.txt';
        
        const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
});

// 在页面上下文中执行的函数 - 提取所有文本
function extractAllText() {
    const pageTitle = document.title || '网页文本内容';
    
    // 获取所有文本节点并分析元素类型
    function getTextNodesWithAnalysis(node) {
        let textNodes = [];
        let elementAnalysis = {};
        
        function traverse(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                // 过滤掉只有空白字符的文本节点
                if (node.textContent.trim()) {
                    textNodes.push({
                        text: node.textContent,
                        parentTag: node.parentNode.nodeName.toLowerCase()
                    });
                    
                    // 统计元素类型
                    const tagName = node.parentNode.nodeName.toLowerCase();
                    elementAnalysis[tagName] = (elementAnalysis[tagName] || 0) + 1;
                }
            } else {
                // 跳过脚本、样式等标签
                const excludedTags = ['script', 'style', 'noscript', 'iframe', 'object', 'embed'];
                if (!excludedTags.includes(node.nodeName.toLowerCase())) {
                    for (let i = 0; i < node.childNodes.length; i++) {
                        traverse(node.childNodes[i]);
                    }
                }
            }
        }
        
        traverse(node);
        return { textNodes, elementAnalysis };
    }
    
    // 专门获取pre元素内容
    function getPreElementsText() {
        const preElements = document.getElementsByTagName('pre');
        let preText = '';
        
        for (let pre of preElements) {
            if (pre.textContent.trim()) {
                preText += pre.textContent + '\n\n';
            }
        }
        
        return preText;
    }
    
    const { textNodes, elementAnalysis } = getTextNodesWithAnalysis(document.body);
    const preText = getPreElementsText();
    
    let allText = '';
    
    // 合并所有文本节点内容
    textNodes.forEach(node => {
        allText += node.text + '\n';
    });
    
    // 添加pre元素内容
    if (preText) {
        allText += '\n\n--- PRE 元素内容 ---\n\n' + preText;
        elementAnalysis['pre'] = (elementAnalysis['pre'] || 0) + 1;
    }
    
    // 清理文本：移除多余的空行和空白字符
    allText = allText.replace(/\n\s*\n/g, '\n\n').trim();
    
    return {
        text: allText,
        title: pageTitle,
        elementAnalysis: elementAnalysis
    };
}

// 在页面上下文中执行的函数 - 提取选中文本
function extractSelectedText() {
    const selection = window.getSelection();
    
    if (!selection || selection.rangeCount === 0 || selection.toString().trim() === '') {
        return { hasSelection: false };
    }
    
    const pageTitle = document.title || '网页文本内容';
    let selectedText = selection.toString();
    let elementAnalysis = {};
    let selectedElementTypes = new Set();
    
    // 分析选中区域包含的元素类型
    for (let i = 0; i < selection.rangeCount; i++) {
        const range = selection.getRangeAt(i);
        const startContainer = range.startContainer;
        
        // 遍历选中范围的父元素
        let currentNode = startContainer;
        while (currentNode && currentNode !== document.body) {
            if (currentNode.nodeType === Node.ELEMENT_NODE) {
                const tagName = currentNode.nodeName.toLowerCase();
                selectedElementTypes.add(tagName);
                elementAnalysis[tagName] = (elementAnalysis[tagName] || 0) + 1;
            }
            currentNode = currentNode.parentNode;
        }
    }
    
    return {
        hasSelection: true,
        text: selectedText,
        title: pageTitle,
        elementAnalysis: elementAnalysis,
        selectedElementTypes: Array.from(selectedElementTypes)
    };
}