const { app, BrowserWindow, Tray, Menu } = require('electron');
const path = require('path');

let mainWindow = null;
let tray = null;

// 标记是否正在退出应用（用于区分用户主动退出和关闭窗口）
let isQuitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');

  // 【关键】拦截窗口的 close 事件
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      // 不是真正退出，则隐藏窗口并阻止关闭
      event.preventDefault();
      mainWindow.hide();
    }
    // 如果 isQuitting === true，则允许窗口正常关闭，后续 app.quit() 会退出应用
  });

  // 窗口真正关闭时清空引用（仅当 isQuitting = true 时才会触发）
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 创建系统托盘
function createTray() {
  // 请确保项目根目录下存在 icon.png 文件
  const iconPath = path.join(__dirname, 'favicon.ico');
  tray = new Tray(iconPath);
  tray.setToolTip('我的应用');

  // 右键菜单
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          // 可选：如果希望窗口最大化，可取消下一行注释
          // if (!mainWindow.isMaximized()) mainWindow.maximize();
        }
      }
    },
    {
      label: '退出',
      click: () => {
        isQuitting = true;   // 设置退出标志，允许窗口真正关闭
        app.quit();          // 退出应用
      }
    }
  ]);
  tray.setContextMenu(contextMenu);

  // 左键点击托盘图标：显示窗口（如果窗口隐藏则显示）
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        // 如果窗口已可见，可做其他操作（如聚焦），这里不做额外处理
        // 如果需要最大化，可取消下一行注释
        // if (!mainWindow.isMaximized()) mainWindow.maximize();
      } else {
        mainWindow.show();
      }
    }
  });
}

app.on('ready', () => {
  createWindow();
  createTray();   // 创建托盘图标
});

// 【修改】原有的 window-all-closed 逻辑会导致关闭所有窗口后退出应用
// 现在因为窗口关闭只是隐藏，这个事件实际上永远不会触发（因为窗口不会真正全部关闭）
// 所以可以保留，也可以移除。这里保留但不会影响行为。
app.on('window-all-closed', () => {
  // 注意：由于窗口隐藏而非关闭，此事件通常不会执行
  // 但如果所有窗口确实被关闭（例如用户通过其他方式关闭），仍遵循原规则
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // macOS 上点击 dock 图标时，如果没有窗口则创建新窗口
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  } else {
    // 如果有窗口但可能被隐藏，则显示它
    const win = BrowserWindow.getAllWindows()[0];
    win.show();
  }
});