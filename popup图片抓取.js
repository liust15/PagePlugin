// 主题切换功能
document.addEventListener('DOMContentLoaded', function() {
  const themeOptions = document.querySelectorAll('.theme-option');
  const body = document.body;
  
  // 从本地存储加载主题偏好
  const savedTheme = localStorage.getItem('selectedTheme');
  if (savedTheme) {
	body.className = savedTheme;
	updateActiveTheme(savedTheme);
  }
  
  // 为每个主题选项添加点击事件
  themeOptions.forEach(option => {
	option.addEventListener('click', function() {
	  const theme = this.getAttribute('data-theme');
	  body.className = theme;
	  updateActiveTheme(theme);
	  
	  // 保存主题偏好到本地存储
	  localStorage.setItem('selectedTheme', theme);
	});
  });
  
  function updateActiveTheme(activeTheme) {
	themeOptions.forEach(option => {
	  if (option.getAttribute('data-theme') === activeTheme) {
		option.classList.add('active');
	  } else {
		option.classList.remove('active');
	  }
	});
  }
});

// 按钮事项功能
document.addEventListener('DOMContentLoaded', function() {
  const fetchButton = document.getElementById('fetchImages');
  const downloadButton = document.getElementById('downloadSelected');
  const previewContainer = document.getElementById('previewContainer');
  const selectedCount = document.getElementById('selectedCount');
  const selectAllButton = document.getElementById('selectAll');
  const selectAllButtonFoot = document.getElementById('selectAllFoot');
  const deselectAllButton = document.getElementById('deselectAll');
  const batchRenameJfif = document.getElementById('batchRenameJfif');

  const minWidthInput = document.getElementById('minWidth');
  const minHeightInput = document.getElementById('minHeight');
  const pageTitleElement = document.getElementById('pageTitle');
  const createDirMoveJfif = document.getElementById('createDirMoveJfif');
  const statusInfo = document.getElementById('statusInfo');
  const generatedLink = document.getElementById('generatedLink');

  let currentImages = [];
  let selectedImages = new Set();
  let currentPageTitle = '';

  // 初始化获取网页标题
  initializePageTitle();
  
  // 加载抓图
  fetchPageImages()

  // 抓取图片按钮点击事件
  fetchButton.addEventListener('click', fetchPageImages);

  // 下载选中图片按钮点击事件
  downloadButton.addEventListener('click', downloadSelectedImages);

  // 全选/全不选按钮
  selectAllButton.addEventListener('click', selectAllImages);
  selectAllButtonFoot.addEventListener('click', selectAllImages);
  deselectAllButton.addEventListener('click', deselectAllImages);
  
  // 点击按钮链接事件
  // batchRenameJfif.addEventListener('click', function() {
	// const baseUrl = 'http://localhost:8501/批量更名下载目录图片jfif_api';
    // const cleanTitle = cleanFileName(currentPageTitle);
    // const encodedTitle = encodeURIComponent(cleanTitle);
    // const link = `${baseUrl}?subdir=${encodedTitle}`;
    
    // generatedLink.href = link;
    // generatedLink.textContent = link;
    // linkSection.style.display = 'block';
	// generatedLink.click();
  // });
  
  // 点击按钮链接事件
  // createDirMoveJfif.addEventListener('click', function() {
	// const baseUrl = 'http://127.0.0.1:8501/创建目录移动图片api';
    // const cleanTitle = cleanFileName(currentPageTitle);
    // const encodedTitle = encodeURIComponent(cleanTitle);
    // const link = `${baseUrl}?subdir=${encodedTitle}`;
    
    // generatedLink.href = link;
    // generatedLink.textContent = link;
    // linkSection.style.display = 'block';
	// generatedLink.click();
  // });

  // 直接生成链接
  // createDirMoveJfifFunc()
  // async function createDirMoveJfifFunc(){
	// const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
	// currentPageTitle = tab.title || '未命名页面';
    // const baseUrl = 'http://127.0.0.1:8501/创建目录移动图片api';
	// const cleanTitle = cleanFileName(currentPageTitle);
    // const encodedTitle = encodeURIComponent(cleanTitle);
    // const link = `${baseUrl}?subdir=${encodedTitle}`;
    
    // generatedLink.href = link;
    // generatedLink.textContent = '创建目录移动图片api';
	// generatedLink.title = 'Streamlit创建目录移动图片api'; // 鼠标悬停提示
    // linkSection.style.display = 'block';
  // }

  // 初始化网页标题
  async function initializePageTitle() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      currentPageTitle = tab.title || '未命名页面';
      const cleanTitle = cleanFileName(currentPageTitle);
      pageTitleElement.textContent = `${cleanTitle.length > 30 ? cleanTitle.slice(0, 30) + '...' : cleanTitle}`;
      pageTitleElement.title = currentPageTitle; // 添加完整标题提示
	  
	  // sendMessageToContent(tab)
	  // sendMessageToContent(pageTitleElement.textContent)
	  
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

	// 专门用于下载路径的清理函数
	function cleanDownloadPath(filename) {
	  let cleaned = cleanFileName(filename);
	  
	  // 确保不以点开头或结尾
	  cleaned = cleaned.replace(/^\.+|\.+$/g, '');
	  
	  // 确保不是保留名称
	  const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
	  if (reservedNames.includes(cleaned.toUpperCase())) {
		cleaned = '_' + cleaned;
	  }
	  
	  return cleaned || 'webpage_images';
	}
	
	// 向内容脚本发送消息，调试
	async function sendMessageToContent(message){
		const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
		const response = chrome.tabs.sendMessage(tab.id, {
			action: 'debug',
			message: message
		});
	}

  // 抓取页面图片
  async function fetchPageImages() {
    const minWidth = parseInt(minWidthInput.value) || 0;
    const minHeight = parseInt(minHeightInput.value) || 0;

    try {
      fetchButton.disabled = true;
      fetchButton.textContent = '抓取中...';

      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
	  // 尝试注入内容脚本（如果尚未注入） 需要权限
	  try {
	    await chrome.scripting.executeScript({
	  	  target: { tabId: tab.id },
	  	  files: ['content图片抓取.js']
	    });
	    // console.warn('内容脚本注入成功');
	  } catch (injectError) {
		// console.error('内容脚本可能已存在:', injectError);
	    console.log(injectError)
	  }
	  
      // 注入脚本 或刷新
	  // chrome.tabs.reload(tab.id);
	  
      // 向内容脚本发送消息，获取图片
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'getImages',
        minWidth: minWidth,
        minHeight: minHeight
      });

      if (response && response.images) {
        currentImages = response.images;
        selectedImages.clear();
        renderImagePreviews(currentImages);
        updateSelectedCount();
        downloadButton.disabled = true;
      } else {
        previewContainer.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: #666;">未找到符合要求的图片</div>';
      }
    } catch (error) {
      console.error('抓取图片失败:', error);
      previewContainer.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: red;">抓取图片失败，请刷新页面重试</div>';
    } finally {
      fetchButton.disabled = false;
      fetchButton.textContent = '抓取图片';
    }
  }

  // 渲染图片预览 - 两列布局
  function renderImagePreviews(images) {
    if (images.length === 0) {
      previewContainer.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: #666;">未找到符合要求的图片</div>';
      return;
    }

    previewContainer.innerHTML = '';
    images.forEach((img, index) => {
      const imgItem = document.createElement('div');
      imgItem.className = 'preview-item';
      
      const checkboxContainer = document.createElement('div');
      checkboxContainer.style.marginBottom = '5px';
      
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'checkbox';
      checkbox.id = `img-${index}`;
      checkbox.dataset.index = index;
      checkbox.addEventListener('change', handleCheckboxChange);

      const label = document.createElement('label');
      label.htmlFor = `img-${index}`;
      label.style.marginLeft = '5px';
      label.textContent = `选择图片 ${index + 1}`;

      checkboxContainer.appendChild(checkbox);
      checkboxContainer.appendChild(label);

      const imgInfo = document.createElement('div');
      imgInfo.className = 'img-info';
      imgInfo.innerHTML = `
        <div><strong>${getImageTypeName(img.type)}</strong></div>
        <div>尺寸: ${img.width}×${img.height}</div>
        <div title="${img.src}">${truncateUrl(img.src)}</div>
      `;

      const imgElement = document.createElement('img');
      imgElement.className = 'preview-img';
      imgElement.src = img.src;
      imgElement.alt = `预览图 ${index + 1}`;
      imgElement.onerror = function() {
        this.style.display = 'none';
        imgInfo.innerHTML += '<div style="color: red;">图片加载失败</div>';
      };

      imgItem.appendChild(checkboxContainer);
      imgItem.appendChild(imgElement);
      imgItem.appendChild(imgInfo);
      previewContainer.appendChild(imgItem);
    });
  }

  // 截断长URL显示
  function truncateUrl(url, maxLength = 40) {
    if (url.length <= maxLength) return url;
    if (url.startsWith('data:')) {
      return 'data:image...' + url.substring(Math.max(url.length - 20, 30));
    }
    return url.substring(0, maxLength) + '...';
  }

  // 获取图片类型名称
  function getImageTypeName(type) {
    const typeNames = {
      'jpeg': 'JPEG',
      'png': 'PNG',
      'gif': 'GIF',
      'webp': 'WebP',
      'svg+xml': 'SVG',
      'bmp': 'BMP'
    };
    return typeNames[type] || type.toUpperCase();
  }

  // 处理复选框变化
  function handleCheckboxChange(event) {
    const index = parseInt(event.target.dataset.index);
    if (event.target.checked) {
      selectedImages.add(index);
    } else {
      selectedImages.delete(index);
    }
    updateSelectedCount();
  }

  // 更新选中计数
  function updateSelectedCount() {
    selectedCount.textContent = `共 ${currentImages.length} 张，已选 ${selectedImages.size} 张图片`;
    downloadButton.disabled = selectedImages.size === 0;
	createDirMoveJfif.disabled = 0;
  }

  // 全选图片
  function selectAllImages() {
    const checkboxes = previewContainer.querySelectorAll('.checkbox');
    checkboxes.forEach((checkbox, index) => {
      checkbox.checked = true;
      selectedImages.add(index);
    });
    updateSelectedCount();
  }

  // 全不选图片
  function deselectAllImages() {
    const checkboxes = previewContainer.querySelectorAll('.checkbox');
    checkboxes.forEach((checkbox, index) => {
      checkbox.checked = false;
      selectedImages.delete(index);
    });
    updateSelectedCount();
  }

  // 下载选中图片 - 修复版本
  async function downloadSelectedImages() {
    if (selectedImages.size === 0) return;

    try {
      downloadButton.disabled = true;
      downloadButton.textContent = '下载中...';

      const selectedImageData = Array.from(selectedImages).map(index => currentImages[index]);
      const folderName = cleanFileName(currentPageTitle) || '未命名页面';
      
      console.log(`开始下载 ${selectedImageData.length} 张图片到文件夹: ${folderName}`);

      // 使用后台脚本进行下载
      const downloadPromises = selectedImageData.map((img, index) => {
		return downloadSingleImage(img, folderName, index);
      });

      // 等待所有下载开始
      const results = await Promise.allSettled(downloadPromises);
	  
      const successfulDownloads = results.filter(result => result.status === 'fulfilled').length;
      const failedDownloads = results.filter(result => result.status === 'rejected').length;

      // 显示下载结果
      let message = `成功开始下载 ${successfulDownloads} 张图片到文件夹 "${folderName}"`;
      if (failedDownloads > 0) {
        message += `\n${failedDownloads} 张图片下载失败`;
      }
      
      // 结果提示
	  // alert(message);
	  // statusInfo.innerHTML = message
	  
      // 清空选择
      selectedImages.clear();
      updateSelectedCount();
	  
	  // 全部不选
	  // 完成提示
	  deselectAllButton.click();
	  selectedCount.textContent = '下载完成!';

    } catch (error) {
      console.error('下载失败:', error);
      alert('下载失败: ' + error.message);
    } finally {
      downloadButton.disabled = false;
      downloadButton.textContent = '下载选中图片';
    }
  }

  // 下载单张图片
  function downloadSingleImage(img, folderName, index) {
    return new Promise((resolve, reject) => {
      try {
        const extension = getFileExtension(img.type);
        // 创建带目录的文件名 ${folderName}/
        const filename = `image_${index + 1}_${img.width}x${img.height}.${extension}`;
        
        console.log(`下载: ${filename}`);
		// alert(filename);

		// 默认下载目录
		// chrome.downloads.setDefaultFolder({
			// path: folderName
		// });

        // 前端下载 辅助工具 创建目录移动图片api

		// conflictAction: 'uniquify'	唯一化	自动修改文件名以避免冲突，例如在文件名后添加 "(1)"。
		// conflictAction: 'overwrite'	覆盖	直接覆盖已存在的文件。
		// conflictAction: 'prompt'	提示	提示用户选择是覆盖还是保留两个文件。

		// chrome.downloads.download({
          // filename: filename,
          // url: img.src,
          // saveAs: false,
          // conflictAction: 'uniquify'
        // }, (downloadId) => {
          // if (chrome.runtime.lastError) {
            // console.error(`下载失败: ${chrome.runtime.lastError.message}`);
            // reject(new Error(chrome.runtime.lastError.message));
          // } else {
            // console.log(`下载开始，ID: ${downloadId}`);
            // resolve(downloadId);
          // }
        // });
		
		
		// 发送消息到后台 background.js 建目录 保存文件
		// chrome.downloads.onDeterminingFilename.addListener
		
		// popup.js → content.js	chrome.tabs.sendMessage(tabId, message)
		// popup.js → background.js	chrome.runtime.sendMessage
		// content.js → background.js	chrome.runtime.sendMessage
		// background.js → content.js	chrome.tabs.sendMessage(tabId, message)

		// 后台下载数据

		const downloadData = {
			subdir: folderName,
			filename: filename,
			content: img.src,
			type: 'image/jpeg'
		};
		
		const response = chrome.runtime.sendMessage({
			action: 'downloadSingleImage',
			data: downloadData
		});
		if (response) {
			console.log('下载响应:', response.status);
			resolve(response.promiseObj);
		} else {
			console.error('发送失败:', chrome.runtime.lastError);
			reject(chrome.runtime.lastError);
		}

	  // error
      } catch (error) {
        console.error(`下载图片 ${index} 时出错:`, error);
        reject(error);
      }
	  
    });
  }
  
  // 获取文件扩展名
  function getFileExtension(imageType) {
    const typeMap = {
      'jpeg': 'jpg',
      'png': 'png', 
      'gif': 'gif',
      'webp': 'webp',
      'svg+xml': 'svg',
      'bmp': 'bmp'
    };
    return typeMap[imageType] || 'jpg';
  }
});

//长截图
document.addEventListener('DOMContentLoaded', function() {
	document.getElementById('screenshotBtn').addEventListener('click', captureScreenshot);
	const selectedCount = document.getElementById('selectedCount');
	
	let tabTitle = ''

	async function captureScreenshot() {
		const btn = document.getElementById('screenshotBtn');
		const status = document.getElementById('status');
		
		// 显示加载状态
		btn.innerHTML = '<span class="loading"></span> 正在生成截图...';
		btn.disabled = true;
		
		status.textContent = '正在准备截图环境...';
		status.className = 'status active';
		
		try {
			// 获取当前活动标签页
			const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
			tabTitle = tab.title || '未知页面'
			
			status.textContent = '正在注入截图脚本...';
			
			// 先注入html2canvas库
			await chrome.scripting.executeScript({
				target: { tabId: tab.id },
				files: ['html2canvas.min.js']
			});
			
			// 然后执行截图函数
			const result = await chrome.scripting.executeScript({
				target: { tabId: tab.id },
				function: takeScreenshot
			});
			
			if (result && result[0] && result[0].result) {
				const imageData = result[0].result;
				
				status.textContent = '正在下载截图...';
				
				// 下载图片
				downloadImage(imageData);
				
				selectedCount.textContent = '截图完成!';
				status.textContent = '截图已成功下载！';
				status.className = 'status active success';
			} else {
				throw new Error('截图失败，未返回有效数据');
			}
			
		} catch (error) {
			console.error('截图失败:', error);
			status.textContent = `截图失败: ${error.message}`;
			status.className = 'status active error';
		} finally {
			// 恢复按钮状态
			btn.innerHTML = '<span>截取长图</span>';
			btn.disabled = false;
			
			// 3秒后隐藏状态信息
			setTimeout(() => {
				status.className = 'status';
			}, 3000);
		}
	}

	// 在目标页面中执行的截图函数
	function takeScreenshot() {
		return new Promise((resolve, reject) => {
			// 检查html2canvas是否已加载
			if (typeof html2canvas === 'undefined') {
				reject(new Error('html2canvas库未正确加载'));
				return;
			}
			
			// 保存当前滚动位置
			const originalScrollX = window.scrollX;
			const originalScrollY = window.scrollY;
			
			// 滚动到页面顶部
			window.scrollTo(0, 0);
			
			// 等待一小段时间确保滚动完成
			setTimeout(() => {
				// 使用html2canvas截取整个页面
				html2canvas(document.body, {
					scale: 2,
					useCORS: true,
					allowTaint: true,
					scrollX: 0,
					scrollY: 0,
					width: document.documentElement.scrollWidth,
					height: document.documentElement.scrollHeight,
					onclone: function(clonedDoc) {
						// 确保复制的文档中的样式正确
						const originalStyles = document.querySelectorAll('style, link[rel="stylesheet"]');
						originalStyles.forEach(style => {
							if (style.cloneNode) {
								clonedDoc.head.appendChild(style.cloneNode(true));
							}
						});
					}
				}).then(canvas => {
					// 将canvas转换为图片数据
					const imageData = canvas.toDataURL('image/png');
					
					// 恢复原始滚动位置
					window.scrollTo(originalScrollX, originalScrollY);
					
					resolve(imageData);
				}).catch(error => {
					// 恢复原始滚动位置（即使出错）
					window.scrollTo(originalScrollX, originalScrollY);
					reject(error);
				});
			}, 200); // 等待200ms确保滚动完成
		});
	}
	
	// 清理文件名（移除非法字符）
	function cleanFileName(filename) {
		return filename
		  .replace(/[<>:"/\\|?*]/g, '_') // 替换非法字符
		  .replace(/\s+/g, ' ')          // 合并多个空格
		  .trim()                         // 去除首尾空格
		  .substring(0, 100);            // 限制长度
	}

	// 下载图片函数
	function downloadImage(imageData) {
		const link = document.createElement('a');
		const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
		// const pageTitle = document.title.substring(0, 50) || '网页截图';
		const pageTitle = cleanFileName(tabTitle) || '网页截图';
		link.download = `${pageTitle}_${timestamp}.png`;
		link.href = imageData;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	}
});