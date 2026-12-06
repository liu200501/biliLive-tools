import request from "./request";

import type { RecorderAPI } from "@biliLive-tools/http/types/recorder.js";
import type { Recorder } from "@biliLive-tools/types";

/**
 * 获取录制器列表，非配置信息
 */
const infoList = async (
  params: RecorderAPI["getRecorders"]["Args"],
): Promise<RecorderAPI["getRecorders"]["Resp"]> => {
  const res = await request.get(`/recorder/list`, { params });
  return res.data.payload;
};

/**
 * 获取录制器配置信息
 */
const get = async (id: string): Promise<Recorder> => {
  const res = await request.get(`/recorder/${id}`);
  return res.data.payload;
};

/** 获取供播放器使用的直播流地址。 */
const getStreamUrl = async (
  id: string,
): Promise<{
  url: string | undefined;
}> => {
  const res = await request.post(`/recorder/${id}/stream`);
  return res.data.payload;
};

const add = async (
  data: RecorderAPI["addRecorder"]["Args"],
): Promise<RecorderAPI["addRecorder"]["Resp"]> => {
  const res = await request.post(`/recorder/add`, data);
  return res.data.payload;
};

const remove = async (
  id: string,
  removeHistory: boolean = false,
): Promise<RecorderAPI["removeRecorder"]["Resp"]> => {
  const res = await request.delete(`/recorder/${id}`, {
    params: { removeHistory },
  });
  return res.data.payload;
};

const update = async (
  id: string,
  preset: RecorderAPI["updateRecorder"]["Args"],
): Promise<RecorderAPI["updateRecorder"]["Resp"]> => {
  const res = await request.put(`/recorder/${id}`, preset);
  return res.data.payload;
};

const startRecord = async (id: string) => {
  const res = await request.post(`/recorder/${id}/start`, {
    id,
  });
  return res.data.payload;
};

const stopRecord = async (id: string) => {
  const res = await request.post(`/recorder/${id}/stop`, {
    id,
  });
  return res.data.payload;
};

const cut = async (id: string) => {
  const res = await request.post(`/recorder/${id}/cut`, {
    id,
  });
  return res.data.payload;
};

const getRecentRecordFolder = async (
  id: string,
): Promise<RecorderAPI["getRecentRecordFolder"]["Resp"]> => {
  const res = await request.get(`/recorder/${id}/recent-record-folder`);
  return res.data.payload;
};

/** 扫描录制目录下最近 N 天的 PK 战报，列出未登记的主播 */
const scanPkReportAnchors = async (
  data: RecorderAPI["scanPkReportAnchors"]["Args"] = {},
): Promise<RecorderAPI["scanPkReportAnchors"]["Resp"]> => {
  const res = await request.post(`/recorder/pk/anchors/scan`, data);
  return res.data.payload;
};

/** 解析单份 PK 战报内容，列出未登记的主播 */
const parsePkReportAnchors = async (
  content: string,
): Promise<RecorderAPI["parsePkReportAnchors"]["Resp"]> => {
  const res = await request.post(`/recorder/pk/anchors/parse`, { content });
  return res.data.payload;
};

/** 按 uid 批量补全主播昵称与主页，结果会写回设置里的 PK 主播档案 */
const resolvePkReportAnchors = async (
  uids: string[],
): Promise<RecorderAPI["resolvePkReportAnchors"]["Resp"]> => {
  const res = await request.post(`/recorder/pk/anchors/resolve`, { uids });
  return res.data.payload;
};

const batchStartRecord = async (
  ids: string[],
): Promise<RecorderAPI["batchStartRecord"]["Resp"]> => {
  const res = await request.post(`/recorder/manager/batch_start_record`, { ids });
  return res.data.payload;
};

const batchStopRecord = async (ids: string[]): Promise<RecorderAPI["batchStopRecord"]["Resp"]> => {
  const res = await request.post(`/recorder/manager/batch_stop_record`, { ids });
  return res.data.payload;
};

const resolveChannel = async (url: string): Promise<RecorderAPI["resolveChannel"]["Resp"]> => {
  const res = await request.get(`/recorder/manager/resolve-channel`, {
    params: { url },
  });
  return res.data.payload;
};

const resolve = async (url: string): Promise<RecorderAPI["resolve"]["Resp"]> => {
  const res = await request.get(`/recorder/manager/resolve`, {
    params: { url },
  });
  return res.data.payload;
};

const batchResolveChannel = async (
  channelURLs: string[],
): Promise<RecorderAPI["batchResolveChannel"]["Resp"]> => {
  const res = await request.post(`/recorder/manager/batchResolveChannel`, { channelURLs });
  return res.data.payload;
};

const getLiveInfo = async (
  ids: string[],
  forceRequest: boolean,
): Promise<RecorderAPI["getLiveInfo"]["Resp"]> => {
  const res = await request.post(`/recorder/manager/live-info`, { ids, forceRequest });
  return res.data.payload;
};

const queryStreamerDetail = async (
  params: RecorderAPI["queryStreamerDetail"]["Args"],
): Promise<RecorderAPI["queryStreamerDetail"]["Resp"]> => {
  const res = await request.get(`/recorder/detail`, { params });
  return res.data.payload;
};

const queryRecordCalendar = async (
  params: RecorderAPI["queryRecordCalendar"]["Args"],
): Promise<RecorderAPI["queryRecordCalendar"]["Resp"]> => {
  const res = await request.get(`/recorder/calendar`, { params });
  return res.data.payload;
};

const recoder = {
  infoList,
  get,
  getStreamUrl,
  add,
  remove,
  update,
  stopRecord,
  startRecord,
  batchStartRecord,
  batchStopRecord,
  resolveChannel,
  resolve,
  batchResolveChannel,
  getLiveInfo,
  cut,
  getRecentRecordFolder,
  scanPkReportAnchors,
  parsePkReportAnchors,
  resolvePkReportAnchors,
  queryStreamerDetail,
  queryRecordCalendar,
};

export default recoder;
