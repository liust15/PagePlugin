// background.js
// 修改一定要重新加载扩展程序

////////////////////////////////////////////////////
// 图片抓取下载
////////////////////////////////////////////////////

// 常量配置：使用 const 声明
// 会话数据：使用 let，做好丢失准备

// 持久化数据：因为无dom，所以不支持localStorage
// 使用 chrome.storage

// 全局变量 标题子目录
// let global_subdir = '';

// 为当前页面生成唯一标识符
// let pageId = 0

// 监听标签页激活
// let activeTabId = null;
// chrome.tabs.onActivated.addListener((activeInfo) => {
    // activeTabId = activeInfo.tabId;
	// console.log('activeTabId:', activeTabId)
// });


class MyClass {
    constructor(key) {
        // 保存对象
		if(key){
			this.key = key;
		}
    }
    get(key) {
        // 使用对象
		return this.key;
    }
}
const myObj = new MyClass();
myObj.action = ''

// 监听下载事件，处理下载状态
chrome.downloads.onChanged.addListener((delta) => {
  if (delta.state && delta.state.current === 'complete') {
    console.log('下载完成:', delta.id);
  } else if (delta.state && delta.state.current === 'interrupted') {
    console.log('下载中断:', delta.id);
  }
});

// 修改background.js 一定要重新加载扩展程序

// 与网站同源 处理图片代理请求
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchImage") {
    fetchImageAsBase64_fetch(request.url)
      .then(base64Data => sendResponse({ success: true, data: base64Data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // 保持消息通道开放以支持异步响应
  }
});

// 获取图片并转换为base64
async function fetchImageAsBase64_xhr(url) {
  try {
    // 使用XMLHttpRequest替代fetch，避免CORS限制
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.responseType = 'blob';
      
      xhr.onload = function() {
        if (xhr.status === 200) {
          const blob = xhr.response;
          const reader = new FileReader();
          reader.onloadend = function() {
            // 这里返回的是base64字符串，不是Promise
            resolve(reader.result);
          };
          reader.onerror = function() {
            reject(new Error('FileReader读取失败'));
          };
          reader.readAsDataURL(blob);
		  console.log(reader)
        } else {
          reject(new Error(`HTTP error! status: ${xhr.status}`));
        }
      };
      
      xhr.onerror = function() {
        reject(new Error('Network error'));
      };
      
      xhr.send();
    });
  } catch (error) {
    console.error('Failed to fetch image:', error);
    throw error;
  }
}

// 获取图片并转换为base64
async function fetchImageAsBase64_fetch(url) {
	console.log('background url:', url)
  try {
    // 尝试使用no-cors模式获取图片
    const response = await fetch(url, {
      method: 'GET',
      mode: 'no-cors'
    });
    
	console.log('fetch:', response)
	
    if (!response.ok && response.type !== 'opaque') {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
	  console.log(reader)
    });
  } catch (error) {
    console.error('Failed to fetch image:', error);
    throw error;
  }
}

// 监听消息 request message
// chrome.runtime.onMessage.addListener((message, sender, sendResponse)

// 监听来自弹出页面的消息（备用方案）
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

  	// console.log('request:', request); // request.action data
	// console.log('sender:', sender); // sender.id url origin

	if (request.action === 'downloadImages') {

		console.log('background 接收到下载请求');
		
		// id onDeterminingFilename
		myObj.action = request.action
		myObj.id = sender.id
	  
		handleBatchDownload(request.images, request.folderName)
		  .then((result) => sendResponse({ success: true, result }))
		  .catch((error) => sendResponse({ success: false, error: error.message }));
		return true; // 保持消息通道开放
	}

	if (request.action === 'downloadSingleImage') {

		console.log('background 接收到下载请求');

		// id onDeterminingFilename
		// pageId = Date.now() + Math.random().toString(36).substr(2, 9);
		// console.log('pageId:', pageId)
		myObj.action = request.action
		myObj.id = sender.id

		// 全局变量
		// global_subdir = request.data.subdir;
		// chrome.storage.local.set({subdir: request.data.subdir}); // promise对象
		myObj.subdir = request.data.subdir;  // class

		// 处理下载 
		promiseObj = handleDownload(request, sender, request.data.filename, request.data.content, request.data.type);

		// 发送响应
		sendResponse({status: 'background 下载开始', promiseObj: promiseObj});

		return true; // 保持消息通道开放，用于异步响应
	}

});

// 检索数据使用 Promise
async function getStorage(key) {
    try {
        const result = await chrome.storage.local.get([key]);
        console.log('Value ' ,key, result[key]);
		return result[key]
    } catch (error) {
        console.error('Error',key, error);
    }
}

function hasExtension(filename) {
    return filename.lastIndexOf('.') !== -1 && filename.lastIndexOf('.') !== 0;
}

// 加强版文件名清理函数
function cleanFileNameMore(filename) {
  if (!filename) return 'untitled';
  
  return filename
	.replace(/[<>:"/\\|?*]/g, '_') // 基本非法字符
	.replace(/[|\u0000-\u001F\u007F-\u009F]/g, '_') // 控制字符
	.replace(/^[\s.]+|[\s.]+$/g, '') // 首尾空格和点号
	.replace(/\s+/g, ' ') // 合并多个空格
	.replace(/_{2,}/g, '_') // 合并多个下划线
	.trim()
	.substring(0, 100) // 限制长度
	|| 'untitled'; // 确保不会返回空字符串
}

function handleDownload(request, sender, filename, content, mimeType = 'text/plain') {
	// console.log('handleDownload:', request, sender)
	if (myObj.action === 'downloadSingleImage') {

		// 修改background.js 一定要重新加载扩展程序
		
		// conflictAction: 'uniquify'	唯一化	自动修改文件名以避免冲突，例如在文件名后添加 "(1)"。
		// conflictAction: 'overwrite'	覆盖	直接覆盖已存在的文件。
		// conflictAction: 'prompt'	提示	提示用户选择是覆盖还是保留两个文件。
		
		// chrome.downloads.download({
			// filename: filename,
			// url: content,
			// saveAs: false
		// }, (downloadId) => {
			// // 回调
			// if (chrome.runtime.lastError) {
				// console.error('下载失败:', chrome.runtime.lastError);
			// } else {
				// console.log(`文件下载成功`);
			// }
		// });
		
		// Promise 主要用于处理 JavaScript 中的异步操作
		// 在你的 Chrome 扩展开发中，使用 Promise 可以更好地管理异步操作，如文件下载、API 调用等
		// new Promise((resolve) => resolve()) 创建一个立即成功的空 Promise
		
		return new Promise((resolve, reject) => {
		  chrome.downloads.download({filename: filename, url: content, saveAs: false}, (downloadId) => {
			// 当前回调 其他回调问题 global_action
			if (downloadId == null) {
			  if (chrome.runtime.lastError) {
				console.error(`下载失败:`, chrome.runtime.lastError.message);
				reject(new Error(chrome.runtime.lastError.message));
			  }
			} else {
				resolve(downloadId);
			}
		  });
		});
	}
}

// chrome.downloads.onDeterminingFilename.addListener 
// Chrome 扩展程序 API 中的一个方法，它允许你在 Chrome 决定下载文件的文件名时，介入并自定义这个文件名或保存路径

// 示例：将所有文件保存到 如"my_downloads" 子文件夹下，保持原文件名
// 多个下载可能名称相同

chrome.downloads.onDeterminingFilename.addListener(function(request, suggest) {
	
	// chrome.downloads.download 返回request.byExtensionId byExtensionName
	// console.log('downloadSingleImage request:', request)
	// console.log('downloadSingleImage suggest:', suggest)

	// 检查是否来自当前页面
    // if (request.pageId === pageId) {
	// 只处理来自当前激活标签页的下载
    // if (request.tabId === activeTabId) {

	// request.byExtensionId popup.sendMesage	
	if (request.byExtensionId && myObj.action === 'downloadSingleImage') {

		
		console.log("检测到新的下载，正在重命名...");

		// 下载文件
		// 构建你自定义的文件名，例如：前缀 + 下载ID + 后缀
		// 可以使用逻辑或操作符||来为变量赋一个默认值，当变量本身就是undefined、null或空字符串时
		let clearFilenNme = request.filename || '下载.jfif'
		clearFilenNme = cleanFileNameMore(clearFilenNme)
		if (!hasExtension(clearFilenNme)){
			clearFilenNme += '.jfif'
		}
		console.log('clearFilenNme:', clearFilenNme)

		// global class
		// console.log('global subdir', global_subdir)
		// subdir = global_subdir
		
		console.log('myobj subdir', myObj.subdir)
		subdir = myObj.subdir

		// storage Promise
		// suggestCallback may not be called more than once.
		// subdir 目录为[object Promise]

		// subdir = getStorage('subdir').then(result => {
			// console.log(result);
		// })

		// 通过 suggest 函数向浏览器建议新的文件名
		suggest({filename: `${subdir}/${clearFilenNme}`});
	}
});


////////////////////////////////////////////////////
// 图片抓取下载
////////////////////////////////////////////////////


