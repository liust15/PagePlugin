document.addEventListener('DOMContentLoaded', function() {
	const tabs = document.querySelectorAll('.tab');
	const tabContents = document.querySelectorAll('.tab-content');
	
	tabs.forEach(tab => {
		tab.addEventListener('click', () => {
			// 移除所有标签和内容的active类
			tabs.forEach(t => t.classList.remove('active'));
			tabContents.forEach(content => content.classList.remove('active'));
			
			// 为当前标签和对应内容添加active类
			tab.classList.add('active');
			const tabId = tab.getAttribute('data-tab');
			document.getElementById(tabId).classList.add('active');
		});
	});
	
	// 为第一个标签添加示例iframe
	const firstIframe = document.querySelector('#home iframe');
	firstIframe.src = 'popup文字抓取.html';
	
	const twoIframe = document.querySelector('#picture iframe');
	twoIframe.src = 'popup图片抓取.html';
	
	const threeIframe = document.querySelector('#moveie iframe');
	threeIframe.src = 'popup视频链接.html';
	
	const fourIframe = document.querySelector('#pwd iframe');
	fourIframe.src = 'popup密码管理.html';
});