// 内容脚本 - 在页面加载时自动运行
(function() {
    'use strict';
    
    console.log('M3U8链接抓取工具内容脚本已加载');
    
    // 监听来自popup的消息
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'findM3U8Links') {
            const links = findM3U8Links();
            sendResponse({ m3u8Links: links });
        }
        return true;
    });
    
    // 查找M3U8链接的主函数
    function findM3U8Links() {
        const m3u8Links = new Set();
        
        // 方法1: 从视频元素中查找
        const videoElements = document.querySelectorAll('video');
        videoElements.forEach(video => {
            if (video.src && video.src.includes('.m3u8')) {
                m3u8Links.add(video.src);
            }
            
            // 检查<source>标签
            const sources = video.querySelectorAll('source');
            sources.forEach(source => {
                if (source.src && source.src.includes('.m3u8')) {
                    m3u8Links.add(source.src);
                }
            });
        });
        
        // 方法2: 从页面文本内容中查找
        const m3u8Regex = /https?:\/\/[^\s"']+\.m3u8(?:\?[^\s"']*)?/gi;
        const pageText = document.body.innerText;
        const textMatches = pageText.match(m3u8Regex);
        if (textMatches) {
            textMatches.forEach(match => m3u8Links.add(match));
        }
        
        // 方法3: 从脚本和JSON数据中查找
        const scripts = document.querySelectorAll('script');
        scripts.forEach(script => {
            if (script.textContent) {
                const scriptMatches = script.textContent.match(m3u8Regex);
                if (scriptMatches) {
                    scriptMatches.forEach(match => m3u8Links.add(match));
                }
            }
        });
        
        // 方法4: 从网络请求中查找（通过性能API）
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
    
    // 页面加载完成后自动查找一次M3U8链接（可选）
    window.addEventListener('load', () => {
        console.log('页面加载完成，自动查找M3U8链接');
        const links = findM3U8Links();
        if (links.length > 0) {
            console.log('找到M3U8链接:', links);
        }
    });
})();