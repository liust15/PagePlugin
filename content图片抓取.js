// 监听来自弹出页面的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
	// popup debug
	if (request.action === 'debug') {
		console.log(request.message)
		return true;
	}
	// popup getImages
	if (request.action === 'getImages') {
		console.log('getImages')
		const images = getAllImages(request.minWidth, request.minHeight);
		sendResponse({ images: images });
		return true;
	}
});

// 获取页面所有图片
function getAllImages(minWidth = 0, minHeight = 0) {
  const images = [];
  const imgElements = document.querySelectorAll('img');
  const canvasElements = document.querySelectorAll('canvas');
  
  console.log(`找到 ${imgElements.length} 个图片元素, ${canvasElements.length} 个canvas元素`);
  
 
  // 处理普通图片元素
  // forEach循环不会等待Promise解析
  // for (const [index, img] of imgElements.entries()) {
  imgElements.forEach((img, index) => {
    try {
		// let base64Data
      let src = img.src || img.currentSrc || img.dataset.src;
      if (!src) return;
	  
	  // 如果不是 data:image，直接使用,http fetch cors跨域问题 background 同源代理
	  // if (img.naturalHeight>=minHeight) {
		  
		  // console.log('image:', index, src.slice(0,15))
	  
		  // if (src.startsWith("http")) {
				// console.log('proxy1:', index, src)
				
				// // // 返回 Promise需要解析
				// // // Prototype: Promise, PromiseState: "fulfilled", PromiseResult: ...

				// // // 使用后台脚本进行下载
				// // // result会是空的（因为异步操作还没完成，你就已经使用result了）
				// // // 使用for...of循环代替forEach，这样可以配合await等待每个异步操作完成。
				// // result = await loadImageViaProxy(src, index);

				// // // 正确的方式 - 使用.then()或await获取解析后的值
				// // // loadImageViaProxy(src,index).then(base64Data => {
					// // // 这里base64Data是实际的base64字符串
					// // // console.log('base64:', base64Data.slice(0,15))
					// // // result = base64Data;
				// // // });
				
				// // 缓存 服务器禁止策略
				// src = getImageFromCache(src).then(data => {
					// console.log('data:', data.data.slice(0,15) || '');
					
					// // return data.data;
					// // 处理逻辑...
					
				// });
				
				// console.log('proxy2:', index, src)

		  // }
		// }

      // 检查图片尺寸
      const width = img.naturalWidth || img.width || img.offsetWidth;
      const height = img.naturalHeight || img.height || img.offsetHeight;
	  
	  // debug
	  // console.log(index,'宽'+width, '高'+height, src.slice(0,15))
      
      if (width >= minWidth && height >= minHeight) {
        images.push({
          src: src,
          width: width,
          height: height,
          type: getImageType(src),
          originalSrc: src
        });
      }
    } catch (error) {
      console.error(`处理图片 ${index} 时出错:`, error);
    }
  });

  // 处理 Canvas 元素（如果有）
  canvasElements.forEach((canvas, index) => {
    try {
      const width = canvas.width || canvas.offsetWidth;
      const height = canvas.height || canvas.offsetHeight;
      
      if (width >= minWidth && height >= minHeight) {
        const dataUrl = canvas.toDataURL('image/png');
        images.push({
          src: dataUrl,
          width: width,
          height: height,
          type: 'png',
          originalSrc: 'canvas'
        });
      }
    } catch (error) {
      console.error(`处理canvas ${index} 时出错:`, error);
    }
  });

  console.log(`最终返回 ${images.length} 张符合条件的图片`);
  return images;
}

// 从缓存获取图片数据
async function getImageFromCache(url) {
	try {
		// 尝试从缓存中获取
		const cache = await caches.open('image-cache');
		const cachedResponse = await cache.match(url);
		// console.log('cache:', cachedResponse)
		if (cachedResponse) {
			const blob = await cachedResponse.blob();
			return {
				data: await blobToDataURL(blob),
				cacheStatus: 'hit'
			};
		}
		
		// try {
			// // 如果缓存中没有，则通过网络获取并缓存
			// const response = await fetch(url);
			// if (response.ok) {
				// // 克隆响应以同时使用和缓存
				// cache.put(url, response.clone());
				// const blob = await response.blob();
				// return {
					// data: await blobToDataURL(blob),
					// cacheStatus: 'miss'
				// };
			// }
		// } catch(error){
			// // console.log(error)
		// }
		
		// throw new Error('获取图片失败');
	} catch (error) {
		// console.error('获取图片数据失败:', error);
		return {
			data: null,
			cacheStatus: 'error',
			error: error.message
		};
	}
}

// 将Blob转换为Data URL
function blobToDataURL(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result);
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}


// 通过背景脚本代理加载图片
function loadImageViaProxy2(url, index) {
  return chrome.runtime.sendMessage(
	{ action: "fetchImage", url: url },
	response => {
	  if (response && response.success) {
		console.log('response:', response)
		return response.data;
	  } else {
		console.log(chrome.runtime.lastError);
	  }
	}
  );
}

// 通过背景脚本代理加载图片
async function loadImageViaProxy(url, index) {
	return await new Promise((resolve, reject) => {
	  chrome.runtime.sendMessage(
		{ action: "fetchImage", url: url },
		response => {
		  if (response && response.success) {
			// console.log('response:', response)
			resolve(response.data);
		  } else {
			// reject(new Error(response ? response.error : 'unknown error'));
			reject(new Error('unknown error'))
		  }
		}
	  );
	});
}

// 获取图片的二进制数据
// 通过 mode: 'cors' 和 credentials: 'omit' 处理跨域请求
// async function fetchImageAsBase64(imageUrl) {
	// // # 设置请求头，模拟浏览器访问
	// let headers = {
		// "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36 Edg/116.0.1938.54"
	// }
	
	// try {
	  // const response = await fetch(imageUrl, {
		// method: 'GET',
		// header: headers,
		// mode: 'cors',
		// credentials: 'omit'
	  // });
	  
	  // if (!response.ok) {
		// throw new Error(`HTTP error! status: ${response.status}`);
	  // }
	  
	  // const blob = await response.blob();
	  // return new Promise((resolve, reject) => {
		// const reader = new FileReader();
		// reader.onloadend = () => resolve(reader.result);
		// reader.onerror = reject;
		// reader.readAsDataURL(blob);
	  // });
	// } catch (error) {
	  // console.error('Failed to fetch image:', error);
	  // return null;
	// }
// }

// 获取图片类型
function getImageType(src) {
  if (src.startsWith('data:')) {
    const match = src.match(/data:image\/(\w+)/);
    return match ? match[1].toLowerCase() : 'unknown';
  }
  
  const url = src.split('?')[0];
  const extension = url.split('.').pop().toLowerCase();
  const types = {
    'jpg': 'jpeg',
    'jpeg': 'jpeg', 
    'png': 'png',
    'gif': 'gif',
    'webp': 'webp',
    'svg': 'svg+xml',
    'bmp': 'bmp'
  };
  
  return types[extension] || 'unknown';
}

// 长截图
// html2canvas.min.js 注入重复定义
// 动态加载html2canvas
// let html2canvasLoaded = false;

// function loadHtml2Canvas() {
  // return new Promise((resolve, reject) => {
    // if (html2canvasLoaded) {
      // resolve();
      // return;
    // }
    // const script = document.createElement('script');
    // script.src = chrome.runtime.getURL('html2canvas.min.js');
    // script.onload = () => {
      // html2canvasLoaded = true;
      // resolve();
    // };
    // script.onerror = reject;
    // document.head.appendChild(script);
  // });
// }

// // 定义截图函数，它将暴露给popup调用
// window.takeScreenshot = async function() {
  // await loadHtml2Canvas();
  // const canvas = await html2canvas(document.body, {
    // scale: 2,
    // useCORS: true,
    // allowTaint: true,
    // scrollX: 0,
    // scrollY: -window.scrollY,
    // width: document.documentElement.scrollWidth,
    // height: document.documentElement.scrollHeight
  // });
  // return canvas.toDataURL('image/png');
// };