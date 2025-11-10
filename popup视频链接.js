document.addEventListener('DOMContentLoaded', function() {
    const currentPageBtn = document.getElementById('currentPageBtn');
    const allPagesBtn = document.getElementById('allPagesBtn');
    const copyBtn = document.getElementById('copyBtn');
    const results = document.getElementById('results');
    const status = document.getElementById('status');
	const statusInfo = document.getElementById('statusInfo');
    
    // 抓取当前页面M3U8链接
    currentPageBtn.addEventListener('click', async () => {
        setStatus('正在抓取当前页面链接...', true);
        
        try {
            // 获取当前活动标签页
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // 注入内容脚本并执行抓取
            const results = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: findM3U8Links
            });
            
			// 结果 显示时去重
			// const m3u8Links = ...new Set(results[0].result); // 允许重复
			const m3u8Links = results[0].result;
			
            displayResults([{ title: tab.title, url: tab.url, m3u8Links }]);
            // setStatus(`成功抓取 ${m3u8Links.length} 个M3U8链接`);
        } catch (error) {
            console.error('抓取失败:', error);
            setStatus('抓取失败: ' + error.message);
        }
    });
    
    // 抓取所有页面M3U8链接
    allPagesBtn.addEventListener('click', async () => {
        setStatus('正在抓取所有页面链接...', true);
        
        try {
            // 获取所有标签页
            const tabs = await chrome.tabs.query({});
            const allResults = [];
            
            for (const tab of tabs) {
				
				if (tab.title === '扩展程序') continue;
				
                try {
                    // 对每个标签页注入内容脚本
                    const results = await chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        function: findM3U8Links
                    });
					
					// console.error 堆叠追踪
					// console.error(`标签页 ${tab.id} ${tab.title}:`);
                    
                    const m3u8Links = results[0].result;
                    if (m3u8Links.length > 0) {
                        allResults.push({
                            title: tab.title,
                            url: tab.url,
                            m3u8Links: m3u8Links
                        });
                    }
                } catch (error) {
                    console.error(`无法访问标签页 ${tab.id} ${tab.title}:`, error);
                }
            }
            
            displayResults(allResults);
            // setStatus(`成功抓取 ${allResults.length} 个页面的M3U8链接`);
        } catch (error) {
            console.error('抓取失败:', error);
            setStatus('抓取失败: ' + error.message);
        }
    });
    
    // 显示抓取结果 去重
    function displayResults(data) {
        results.innerHTML = '';
        
        if (data.length === 0) {
            results.innerHTML = '<div class="empty-state">未找到M3U8链接</div>';
            return;
        }

		// 去重
		// let linkInfo = [];
		let linkInfo = new Set();
		let linkCount = 0;
        // 显示
        data.forEach(item => {
            if (item.m3u8Links && item.m3u8Links.length > 0) {
                item.m3u8Links.forEach(link => {
					link = link.replace(/&amp;/g, "&");
					// if (linkInfo.indexOf(link) == -1) {
						// linkInfo.push(link);
					if (!linkInfo.has(link)) {
						linkInfo.add(link);
						linkCount += 1;
						const resultItem = document.createElement('div');
						resultItem.className = 'result-item';
						resultItem.textContent = `${item.title},${link}`;
						results.appendChild(resultItem);
					}
                });
            }
        });
		
		// 调试
		// setStatusInfo(linkInfo)
		
		// 去重显示
		setStatus(`成功抓取 ${linkCount} 个M3U8链接`);
    }
    
    // 设置状态信息
    function setStatus(message, isLoading = false) {
        if (isLoading) {
            status.innerHTML = `<span class="loading"></span>${message}`;
        } else {
            status.textContent = message;
        }
    }
	
    // 设置状态信息
    function setStatusInfo(message, isLoading = false) {
        if (isLoading) {
            statusInfo.innerHTML = `<span class="loading"></span>${message}`;
        } else {
            statusInfo.textContent = message;
        }
    }
    
    // 复制所有结果到剪贴板
    copyBtn.addEventListener('click', function() {
        const resultItems = document.querySelectorAll('.result-item');
        if (resultItems.length === 0) {
            setStatus('没有可复制的内容');
            return;
        }
        
        let textToCopy = '';
        resultItems.forEach(item => {
            textToCopy += item.textContent + '\n';
        });
        
        navigator.clipboard.writeText(textToCopy.trim())
            .then(() => {
                setStatus('结果已复制到剪贴板');
            })
            .catch(err => {
                setStatus('复制失败: ' + err);
            });
    });
});

// 在页面中查找M3U8链接的函数（将被注入到目标页面）
function findM3U8Links() {
    const m3u8Links = new Set();
    
    // 查找所有可能的M3U8链接来源
    const sources = [
        // 1. 查找<script>标签中的M3U8链接
        ...Array.from(document.scripts).map(script => script.innerHTML),
        
        // 2. 查找JSON数据
        ...Array.from(document.querySelectorAll('*')).map(el => el.innerHTML),
        
        // 3. 查找视频标签
        ...Array.from(document.querySelectorAll('video source')).map(source => source.src),
        
        // 4. 查找所有链接
        ...Array.from(document.querySelectorAll('a')).map(a => a.href)
    ];
    
    // M3U8链接正则表达式
    const m3u8Regex = /https?:\/\/[^\s"']+\.m3u8(?:\?[^\s"']*)?/gi;
    
    // 在所有来源中搜索M3U8链接
    sources.forEach(source => {
        if (typeof source === 'string') {
            const matches = source.match(m3u8Regex);
            if (matches) {
                matches.forEach(match => m3u8Links.add(match));
            }
        }
    });
    
    // 查找网络请求中的M3U8链接（通过性能条目）
    if (window.performance && window.performance.getEntriesByType) {
        const resources = performance.getEntriesByType('resource');
        resources.forEach(resource => {
            if (resource.name.includes('.m3u8')) {
                m3u8Links.add(resource.name);
            }
        });
    }
    
    return Array.from(m3u8Links);
}