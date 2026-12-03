/**
 * 官方直播间分区数据获取（2026-12 验证可用）
 * 数据来源优先级：
 *   1. window.__NEPTUNE_IS_MY_WAIFU__.roomInfoRes.data.room_info（页面 SSR 注入，无请求）
 *   2. GET /xlive/web-room/v1/index/getInfoByRoom?room_id=xxx（官方页面自己的接口）
 *   3. GET /room/v1/Room/get_info?room_id=xxx（老接口，兜底）
 */
interface LiveAreaInfo {
    roomId: number
    parentAreaId: number
    parentAreaName: string
    areaId: number
    areaName: string
    // "手游 · 鸣潮"
    areaText: string
    // 对应直播分区页
    areaPageUrl: string
}

const AREA_PAGE_URL = 'https://live.bilibili.com/p/eden/area-tags'

// 有 @grant 时 window 是沙箱，需要 unsafeWindow；@grant none 直接用 window
const getWindow = (): any => typeof unsafeWindow !== 'undefined' ? unsafeWindow : window

const fetchJson = async (url: string): Promise<any> => {
    try {
        const res = await fetch(url, {
            credentials: 'include',
            headers: {Accept: 'application/json'}
        })
        return await res.json()
    } catch (e) {
        console.warn('[live-area] 请求失败:', url, e)
        return null
    }
}

/**
 * 获取直播间当前分区信息
 * @param win 读取 SSR 数据的 window，默认为页面 window
 */
const getLiveAreaInfo = async (win: any = getWindow()): Promise<LiveAreaInfo | null> => {
    const neptune = win.__NEPTUNE_IS_MY_WAIFU__
    let room: any = null

    // 1. 优先读 SSR 注入
    const roomInfoRes = neptune && neptune.roomInfoRes
    if (roomInfoRes && Number(roomInfoRes.code) === 0 && roomInfoRes.data) {
        room = roomInfoRes.data.room_info || null
    }

    // 解析房间号（用于接口兜底）
    let roomId = 0
    if (neptune && neptune.roomInitRes && neptune.roomInitRes.data) {
        roomId = Number(neptune.roomInitRes.data.room_id) || 0
    }
    if (!roomId) {
        const m = String(win.location.pathname).match(/\/(\d{3,})/)
        roomId = m ? Number(m[1]) : 0
    }

    // 2. 官方 getInfoByRoom 接口
    if (!room && roomId) {
        const json = await fetchJson(`https://api.live.bilibili.com/xlive/web-room/v1/index/getInfoByRoom?room_id=${roomId}`)
        if (json && Number(json.code) === 0 && json.data) {
            room = json.data.room_info || null
        }
    }

    // 3. 老接口兜底
    if (!room && roomId) {
        const json = await fetchJson(`https://api.live.bilibili.com/room/v1/Room/get_info?room_id=${roomId}`)
        if (json && Number(json.code) === 0 && json.data) {
            room = json.data
        }
    }

    if (!room) return null

    const parentAreaId = Number(room.parent_area_id) || 0
    const areaId = Number(room.area_id) || 0
    const parentAreaName = String(room.parent_area_name || '').trim()
    const areaName = String(room.area_name || '').trim()

    return {
        roomId: Number(room.room_id || room.roomid) || roomId,
        parentAreaId,
        parentAreaName,
        areaId,
        areaName,
        areaText: [parentAreaName, areaName].filter(Boolean).join(' · '),
        areaPageUrl: `${AREA_PAGE_URL}?parentAreaId=${parentAreaId}&areaId=${areaId}`
    }
}

export default {
    getLiveAreaInfo
}
