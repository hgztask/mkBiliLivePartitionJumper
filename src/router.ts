import elUtil from "./utils/elUtil";
import defUtl from "./utils/defUtl";
import liveArea from "./api/liveArea";

/**
 * 判断是否为直播间
 * @param url {string}
 * @returns {boolean}
 */
const isLiveRoom = (url: string = location.href): boolean => {
    return url.search('/live.bilibili.com/\\d+') !== -1 ||
        url.search('https://live.bilibili.com/blanc/\\d+') !== -1 ||
        url.includes('live.bilibili.com/blackboard/era');
}

//是否是活动类直播间页面
const isLiveRoomActivity = () => {
    return isLiveRoom() && !document.title.endsWith('哔哩哔哩直播，二次元弹幕直播平台');
}

/**
 * 等待 iframe 内文档加载完成（活动页 iframe 初始为 about:blank）
 * @param iframeEl 目标 iframe
 */
const waitIframeReady = (iframeEl: HTMLIFrameElement): Promise<void> => {
    const doc = iframeEl.contentDocument
    if (doc && doc.readyState === 'complete' && doc.location.href !== 'about:blank') {
        return Promise.resolve()
    }
    return new Promise(resolve => {
        iframeEl.addEventListener('load', () => resolve(), {once: true})
    })
}

/**
 * 插入分区信息按钮
 * @param body 查找插入位置的节点（活动页为 iframe 内的 document）
 * @param win 读取 SSR 数据的 window，不传则使用当前页面
 */
function installLiveSectionButton(body: HTMLElement | any = document.body, win?: any) {
    Promise.all([
        elUtil.elFindCss('div.header-center', body),
        liveArea.getLiveAreaInfo(win)
    ]).then(([el, info]) => {
        if (info === null) return
        const butAEl = document.createElement('a');
        butAEl.target = '_blank';
        butAEl.rel = 'noopener noreferrer';
        butAEl.href = info.areaPageUrl;
        const but = document.createElement('button');
        but.setAttribute('gz_type', 'info')
        but.textContent = info.areaText
        but.title = `当前直播的分区:${info.areaText}`
        butAEl.appendChild(but)
        el.appendChild(butAEl)
    })
}

export default {
    staticRoute(url: string, title: string) {
        if (!isLiveRoom(url)) return
        const isLiveRoomActivityVal = isLiveRoomActivity();
        if (isLiveRoomActivityVal) {
            console.log("直播活动页面")
            elUtil.elFindCss('#player-ctnr iframe').then(el => {
                const iframeEl = el as HTMLIFrameElement
                waitIframeReady(iframeEl).then(() => {
                    const contentDocument = iframeEl.contentDocument as unknown as Document;
                    defUtl.addGzStyle(contentDocument.head, contentDocument.head)
                    installLiveSectionButton(contentDocument, iframeEl.contentWindow)
                })
            })
            return;
        } else {
            installLiveSectionButton()
            console.log("常规直播间", url, title)
        }
    }
}