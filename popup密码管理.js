        // 数据存储键名
        const STORAGE_KEY = 'passwordManagerAccounts';
        
        // 当前编辑的账号ID
        let currentEditId = null;
        
        // 导入数据
        let importData = [];
        
        // DOM元素
        const accountForm = document.getElementById('account-form');
        const accountNameInput = document.getElementById('account-name');
        const usernameInput = document.getElementById('username');
        const passwordInput = document.getElementById('password');
        const notesInput = document.getElementById('notes');
        const saveBtn = document.getElementById('save-btn');
        const cancelBtn = document.getElementById('cancel-btn');
        const accountsList = document.getElementById('accounts-list');
        const exportBtn = document.getElementById('export-btn');
        const messageDiv = document.getElementById('message');
        const formTitle = document.getElementById('form-title');
        const togglePasswordBtn = document.getElementById('toggle-password');
        const importFileInput = document.getElementById('import-file');
        const fileNameSpan = document.getElementById('file-name');
		const importPreview = document.getElementById('import-preview');
        const importStats = document.getElementById('import-stats');
        const totalCountSpan = document.getElementById('total-count');
        const newCountSpan = document.getElementById('new-count');
        const duplicateCountSpan = document.getElementById('duplicate-count');
        const confirmImportBtn = document.getElementById('confirm-import');
        const cancelImportBtn = document.getElementById('cancel-import');
        const importCsvBtn = document.getElementById('import-csv-btn');
        
        // 初始化
        document.addEventListener('DOMContentLoaded', function() {
            loadAccounts();
            
            // 表单提交事件
            accountForm.addEventListener('submit', function(e) {
                e.preventDefault();
                saveAccount();
            });
            
            // 取消按钮事件
            cancelBtn.addEventListener('click', function() {
                resetForm();
            });
            
            // 导出按钮事件
            exportBtn.addEventListener('click', function() {
                exportToCSV();
            });
            
            // 显示/隐藏密码按钮事件
            togglePasswordBtn.addEventListener('click', function() {
                togglePasswordVisibility();
            });
            
            // 导入文件选择事件
            importFileInput.addEventListener('change', function(e) {
                handleFileSelect(e);
            });
            
            // 确认导入事件
            confirmImportBtn.addEventListener('click', function() {
                confirmImport();
            });
            
            // 取消导入事件
            cancelImportBtn.addEventListener('click', function() {
                cancelImport();
            });
            
            // 导入CSV按钮事件
            importCsvBtn.addEventListener('click', function() {
                importFileInput.click();
            });
        });
        
        // 切换密码可见性
        function togglePasswordVisibility() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            togglePasswordBtn.textContent = type === 'password' ? '显示' : '隐藏';
        }
        
        // 加载所有账号
        function loadAccounts() {
            chrome.storage.local.get([STORAGE_KEY], function(result) {
                const accounts = result[STORAGE_KEY] || [];
                displayAccounts(accounts);
            });
        }
        
        // 显示账号列表
        function displayAccounts(accounts) {
            if (accounts.length === 0) {
                accountsList.innerHTML = '<div class="empty-state">暂无保存的账号</div>';
                return;
            }
            
            accountsList.innerHTML = '';
            
            accounts.forEach(account => {
                const accountItem = document.createElement('div');
                accountItem.className = 'account-item';
                accountItem.innerHTML = `
                    <div class="account-info">
                        <div class="account-name">${escapeHtml(account.accountName)}</div>
                        <div class="account-details">
                            <div>用户名: ${escapeHtml(account.username)}</div>
                            <div class="password-row">
                                密码: 
                                <span class="password-display" data-id="${account.id}">
                                    <span class="password-mask">••••••••</span>
                                    <button class="show-password-btn" data-id="${account.id}">显示</button>
                                </span>
                            </div>
                            ${account.notes ? `<div>备注: ${escapeHtml(account.notes)}</div>` : ''}
                        </div>
                    </div>
                    <div class="account-actions">
                        <button class="action-btn edit-btn" data-id="${account.id}">编辑</button>
                        <button class="action-btn delete-btn" data-id="${account.id}">删除</button>
                    </div>
                `;
                
                accountsList.appendChild(accountItem);
            });
            
            // 添加编辑和删除事件监听
            document.querySelectorAll('.edit-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const accountId = this.getAttribute('data-id');
                    editAccount(accountId);
                });
            });
            
            document.querySelectorAll('.delete-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const accountId = this.getAttribute('data-id');
                    deleteAccount(accountId);
                });
            });
            
            // 添加显示密码事件监听
            document.querySelectorAll('.show-password-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const accountId = this.getAttribute('data-id');
                    toggleAccountPasswordVisibility(accountId, this);
                });
            });
        }
        
        // 切换账号密码可见性
        function toggleAccountPasswordVisibility(accountId, button) {
            const passwordDisplay = button.parentElement;
            const passwordMask = passwordDisplay.querySelector('.password-mask');
            
            // if (passwordMask.classList.contains('hidden')) {
			if (button.textContent==='隐藏') {
                // 隐藏密码
                passwordMask.textContent = '••••••••';
                passwordMask.classList.remove('hidden');
                button.textContent = '显示';
            } else {
                // 显示密码
                chrome.storage.local.get([STORAGE_KEY], function(result) {
                    const accounts = result[STORAGE_KEY] || [];
                    const account = accounts.find(acc => acc.id === accountId);
                    
                    if (account) {
                        passwordMask.textContent = account.password;
                        passwordMask.classList.remove('hidden');
                        button.textContent = '隐藏';
                    }
                });
            }
        }
        
        // 保存账号
        function saveAccount() {
            const accountName = accountNameInput.value.trim();
            const username = usernameInput.value.trim();
            const password = passwordInput.value.trim();
            const notes = notesInput.value.trim();
            
            if (!accountName || !username || !password) {
                showMessage('请填写所有必填字段', 'error');
                return;
            }
            
            chrome.storage.local.get([STORAGE_KEY], function(result) {
                let accounts = result[STORAGE_KEY] || [];
                
                if (currentEditId) {
                    // 更新现有账号
                    accounts = accounts.map(account => {
                        if (account.id === currentEditId) {
                            return {
                                ...account,
                                accountName,
                                username,
                                password,
                                notes
                            };
                        }
                        return account;
                    });
                    
                    showMessage('账号更新成功', 'success');
                } else {
                    // 添加新账号
                    const newAccount = {
                        id: Date.now().toString(),
                        accountName,
                        username,
                        password,
                        notes,
                        createdAt: new Date().toISOString()
                    };
                    
                    accounts.push(newAccount);
                    showMessage('账号保存成功', 'success');
                }
                
                // 保存到本地存储
                chrome.storage.local.set({ [STORAGE_KEY]: accounts }, function() {
                    loadAccounts();
                    resetForm();
                });
            });
        }
        
        // 编辑账号
        function editAccount(accountId) {
            chrome.storage.local.get([STORAGE_KEY], function(result) {
                const accounts = result[STORAGE_KEY] || [];
                const account = accounts.find(acc => acc.id === accountId);
                
                if (account) {
                    currentEditId = accountId;
                    accountNameInput.value = account.accountName;
                    usernameInput.value = account.username;
                    passwordInput.value = account.password;
                    notesInput.value = account.notes || '';
                    
                    formTitle.textContent = '编辑账号';
                    saveBtn.textContent = '更新数据';
                    cancelBtn.classList.remove('hidden');
                }
            });
        }
        
        // 删除账号
        function deleteAccount(accountId) {
            if (confirm('确定要删除这个账号吗？')) {
                chrome.storage.local.get([STORAGE_KEY], function(result) {
                    let accounts = result[STORAGE_KEY] || [];
                    accounts = accounts.filter(account => account.id !== accountId);
                    
                    chrome.storage.local.set({ [STORAGE_KEY]: accounts }, function() {
                        showMessage('账号已删除', 'success');
                        loadAccounts();
                        
                        // 如果正在编辑被删除的账号，重置表单
                        if (currentEditId === accountId) {
                            resetForm();
                        }
                    });
                });
            }
        }
        
        // 重置表单
        function resetForm() {
            accountForm.reset();
            currentEditId = null;
            formTitle.textContent = '添加新账号';
            saveBtn.textContent = '保存到本地';
            cancelBtn.classList.add('hidden');
            hideMessage();
            
            // 重置密码显示状态
            passwordInput.setAttribute('type', 'password');
            togglePasswordBtn.textContent = '显示';
        }
        
        // 导出为CSV
        function exportToCSV() {
            chrome.storage.local.get([STORAGE_KEY], function(result) {
                const accounts = result[STORAGE_KEY] || [];
                
                if (accounts.length === 0) {
                    showMessage('没有数据可以导出', 'error');
                    return;
                }
                
                // CSV标题行
                let csvContent = "网站/应用名称,用户名/邮箱,密码,备注,创建时间\n";
                
                // 添加数据行
                accounts.forEach(account => {
                    const row = [
                        account.accountName,
                        account.username,
                        account.password,
                        account.notes || '',
                        new Date(account.createdAt).toLocaleString()
                    ].map(field => `"${field}"`).join(',');
                    
                    csvContent += row + '\n';
                });
                
                // 创建下载链接
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.setAttribute('href', url);
                link.setAttribute('download', `密码管理器_${new Date().toISOString().slice(0, 10)}.csv`);
                link.style.visibility = 'hidden';
                
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                showMessage('CSV文件已导出', 'success');
            });
        }
        
        // 处理文件选择
        function handleFileSelect(e) {
            const file = e.target.files[0];
            if (!file) return;
            
            fileNameSpan.textContent = file.name;
            
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const csvText = e.target.result;
                    const parsedData = parseCSV(csvText);
                    
                    if (parsedData.length === 0) {
                        showMessage('CSV文件中没有有效数据', 'error');
                        return;
                    }
                    
                    importData = parsedData;
                    showImportPreview(parsedData);
                    
                } catch (error) {
                    showMessage('解析CSV文件时出错: ' + error.message, 'error');
                }
            };
            
            reader.readAsText(file);
        }
        
        // 解析CSV数据
        function parseCSV(csvText) {
            const lines = csvText.split('\n').filter(line => line.trim() !== '');
            if (lines.length < 2) return [];
            
            // 检查标题行
            const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
            const expectedHeaders = ['网站/应用名称', '用户名/邮箱', '密码', '备注', '创建时间'];
            
            // 检查标题是否匹配
            let headerMatch = true;
            for (let i = 0; i < Math.min(headers.length, expectedHeaders.length); i++) {
                if (headers[i] !== expectedHeaders[i]) {
                    headerMatch = false;
                    break;
                }
            }
            
            if (!headerMatch) {
                showMessage('CSV文件格式不正确，请使用导出的CSV文件格式', 'error');
                return [];
            }
            
            // 解析数据行
            const data = [];
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                // 简单的CSV解析，处理引号包围的字段
                const values = [];
                let inQuotes = false;
                let currentValue = '';
                
                for (let j = 0; j < line.length; j++) {
                    const char = line[j];
                    
                    if (char === '"') {
                        inQuotes = !inQuotes;
                    } else if (char === ',' && !inQuotes) {
                        values.push(currentValue);
                        currentValue = '';
                    } else {
                        currentValue += char;
                    }
                }
                
                values.push(currentValue);
                
                // 移除字段周围的引号
                const cleanValues = values.map(v => v.replace(/^"|"$/g, '').trim());
                
                if (cleanValues[0] && cleanValues[1] && cleanValues[2]) {
                    data.push({
                        accountName: cleanValues[0],
                        username: cleanValues[1],
                        password: cleanValues[2],
                        notes: cleanValues[3] || '',
                        createdAt: cleanValues[4] || new Date().toISOString()
                    });
                }
            }
            
            return data;
        }
        
        // 显示导入预览
        function showImportPreview(data) {
            importPreview.innerHTML = '';
            importPreview.classList.remove('hidden');
            
            // 只显示前5条作为预览
            const previewCount = Math.min(data.length, 5);
            for (let i = 0; i < previewCount; i++) {
                const item = data[i];
                const previewItem = document.createElement('div');
                previewItem.className = 'preview-item';
                previewItem.innerHTML = `
                    <strong>${escapeHtml(item.accountName)}</strong> - 
                    ${escapeHtml(item.username)} - 
                    ${item.password.substring(0, 3)}***
                `;
                importPreview.appendChild(previewItem);
            }
            
            if (data.length > 5) {
                const moreItem = document.createElement('div');
                moreItem.className = 'preview-item';
                moreItem.textContent = `... 还有 ${data.length - 5} 条记录`;
                importPreview.appendChild(moreItem);
            }
            
            // 计算统计数据
            calculateImportStats(data);
            
            // 显示导入按钮
            confirmImportBtn.classList.remove('hidden');
            cancelImportBtn.classList.remove('hidden');
        }
        
        // 计算导入统计数据
        function calculateImportStats(importData) {
            chrome.storage.local.get([STORAGE_KEY], function(result) {
                const existingAccounts = result[STORAGE_KEY] || [];
                
                let newCount = 0;
                let duplicateCount = 0;
                
                importData.forEach(importItem => {
                    const isDuplicate = existingAccounts.some(existingItem => 
                        existingItem.accountName === importItem.accountName && 
                        existingItem.username === importItem.username
                    );
                    
                    if (isDuplicate) {
                        duplicateCount++;
                    } else {
                        newCount++;
                    }
                });
                
                totalCountSpan.textContent = importData.length;
                newCountSpan.textContent = newCount;
                duplicateCountSpan.textContent = duplicateCount;
                
                importStats.classList.remove('hidden');
            });
        }
        
        // 确认导入
        function confirmImport() {
            if (importData.length === 0) {
                showMessage('没有数据可以导入', 'error');
                return;
            }
            
            chrome.storage.local.get([STORAGE_KEY], function(result) {
                let accounts = result[STORAGE_KEY] || [];
                let importedCount = 0;
                
                importData.forEach(importItem => {
                    // 检查是否已存在相同账号
                    const existingIndex = accounts.findIndex(existingItem => 
                        existingItem.accountName === importItem.accountName && 
                        existingItem.username === importItem.username
                    );
                    
                    if (existingIndex >= 0) {
                        // 更新现有账号
                        accounts[existingIndex] = {
                            ...accounts[existingIndex],
                            password: importItem.password,
                            notes: importItem.notes
                        };
                    } else {
                        // 添加新账号
                        const newAccount = {
                            id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
                            accountName: importItem.accountName,
                            username: importItem.username,
                            password: importItem.password,
                            notes: importItem.notes,
                            createdAt: importItem.createdAt || new Date().toISOString()
                        };
                        accounts.push(newAccount);
                        importedCount++;
                    }
                });
                
                // 保存到本地存储
                chrome.storage.local.set({ [STORAGE_KEY]: accounts }, function() {
                    showMessage(`成功导入 ${importedCount} 条记录`, 'success');
                    loadAccounts();
                    cancelImport();
                });
            });
        }
        
        // 取消导入
        function cancelImport() {
            importFileInput.value = '';
            // fileNameSpan.textContent = '未选择文件';
			fileNameSpan.innerHTML = '格式：同导出格式（含标题）<br>去重：网站/应用名称+用户名/邮箱';
            importPreview.classList.add('hidden');
            importStats.classList.add('hidden');
            confirmImportBtn.classList.add('hidden');
            cancelImportBtn.classList.add('hidden');
            importData = [];
        }
        
        // 显示消息
        function showMessage(text, type) {
            messageDiv.textContent = text;
            messageDiv.className = `message ${type}`;
            messageDiv.classList.remove('hidden');
            
            // 3秒后自动隐藏消息
            setTimeout(() => {
                hideMessage();
            }, 3000);
        }
        
        // 隐藏消息
        function hideMessage() {
            messageDiv.classList.add('hidden');
        }
        
        // 转义HTML特殊字符，防止XSS攻击
        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }