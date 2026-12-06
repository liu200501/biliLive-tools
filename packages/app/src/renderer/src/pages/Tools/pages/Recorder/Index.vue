<template>
  <div class="container">
    <div class="filter-container">
      <n-select
        v-model:value="currentProfileId"
        :options="profileOptions"
        style="width: 150px"
        placeholder="录制配置"
      />
      <n-button size="small" @click="createProfile">新建配置</n-button>
      <n-button size="small" :disabled="!currentProfileId" @click="renameProfile">重命名</n-button>
      <n-button size="small" type="error" :disabled="!currentProfileId" @click="removeProfile">
        删除
      </n-button>
      <n-input
        v-model:value="params.name"
        placeholder="备注或房间号"
        style="width: 140px"
        clearable
      />
      <n-select
        v-model:value="params.platform"
        :options="platformOptions"
        placeholder="平台"
        style="width: 140px"
        clearable
      />
      <n-select
        v-model:value="params.status"
        :options="statusOptions"
        placeholder="录制状态"
        style="width: 140px"
        clearable
      />
      <n-select
        v-model:value="params.autoCheck"
        :options="recordOptions"
        placeholder="监听状态"
        style="width: 140px"
        clearable
      />
      <n-select
        v-model:value="recorderLocalParams.pageSize"
        :options="pageSizeOptions"
        placeholder="每页显示"
        style="width: 110px"
      />
      <n-select
        v-model:value="recorderLocalParams.view"
        :options="viewOptions"
        placeholder="视图"
        style="width: 110px"
      />
      <SortButton
        :field="sortField"
        :direction="recorderLocalParams.sortDirection"
        :options="[
          { label: '默认状态', key: undefined },
          { label: '直播状态', key: 'living' },
          { label: '录制状态', key: 'state' },
          { label: '监听状态', key: 'monitorStatus' },
          { label: '录制时间', key: 'recordTime' },
        ]"
        @update:field="handleSortFieldChange"
        @update:direction="handleSortDirectionChange"
      />
      <ColumnSelector v-model="visibleColumns" :columns="columnConfig" />
      <n-button type="warning" @click="getLiveInfo(true)">刷新</n-button>
      <ButtonGroup :options="actionBtns" @click="handleActionClick">添加</ButtonGroup>
    </div>

    <template v-if="list.length > 0">
      <component
        :is="viewComponent"
        :list="list"
        :sort-field="sortField"
        :sort-directions="sortDirections"
        :visible-columns="visibleColumns"
        @sort="handleSort"
        @startRecord="startRecord"
        @stopRecord="stopRecord"
        @showDetail="viewStreamerDetail"
      >
        <template #cornerAction="{ item }">
          <div class="card-corner-action" @click.stop="viewStreamerDetail(item)">
            <span class="card-corner-action__label">详情</span>
          </div>
        </template>
        <template #action="{ item }">
          <div style="margin-top: 10px" class="section-container">
            <div class="section" @click="startRecord(item.id)">开始录制</div>
            <div v-if="item.recordHandle" class="section" @click="stopRecord(item.id)">
              停止录制
            </div>
            <div
              class="section"
              @click="cut(item.id)"
              v-if="item?.recordHandle?.recorderType === 'bililive'"
            >
              切割
            </div>
            <div
              class="section"
              @click="item.disableAutoCheck ? startMonitor(item.id) : stopMonitor(item.id)"
            >
              {{ item.disableAutoCheck ? "开始监控" : "停止监控" }}
            </div>
            <div class="divider"></div>
            <div class="section" @click="edit(item.id)">直播间设置</div>
            <div class="section" @click="refresh(item.id)">刷新直播间信息</div>
            <div
              v-if="item.living"
              class="section"
              @click="open(item.id, item.owner || item.remarks)"
            >
              观看直播
            </div>
            <div
              v-if="!isWeb"
              class="section"
              @click="openSavePath(item.id, item.recordHandle?.savePath)"
            >
              打开录制文件夹
            </div>

            <div class="section" @click="toWebhook(item.channelId)">Webhook配置</div>
            <div class="section" @click="viewStreamerDetail(item)">录制详情</div>
            <div class="section" @click="viewHistory(item)" style="display: none">录制历史</div>
            <div class="section section-danger" @click="remove(item.id)">删除房间</div>
          </div>
        </template>
      </component>
      <div
        style="margin-top: 20px; display: flex; justify-content: flex-end"
        v-if="pagination.pageCount > 1"
      >
        <n-pagination
          v-model:page="params.page"
          v-model:page-size="recorderLocalParams.pageSize"
          :item-count="pagination.itemCount"
          show-size-picker
          :page-sizes="[10, 20, 30, 40, 50]"
          @update:page="handlePageChange"
          @update:page-size="handlePageSizeChange"
        />
      </div>
    </template>

    <h1 v-else>还木有添加直播捏，添加一个看看吧，支持斗鱼、虎牙、B站、抖音、小红书</h1>

    <addModal
      :id="editId"
      :profile-id="currentProfileId"
      v-model:visible="addModalVisible"
      @confirm="handleModalClose"
    ></addModal>
    <batchAddModal
      v-model:visible="batchAddModalVisible"
      @parsed="handleBatchParsed"
    ></batchAddModal>
    <batchResultModal
      v-model:visible="batchResultModalVisible"
      :results="batchParseResults"
      @completed="handleBatchCompleted"
    ></batchResultModal>
    <batchOperateModal
      v-model:visible="batchOperateModalVisible"
      @completed="handleBatchOperateCompleted"
    ></batchOperateModal>
  </div>
</template>

<script setup lang="ts">
import { recoderApi } from "@renderer/apis";
import { useConfirm } from "@renderer/hooks";
import { useVisibleColumns } from "@renderer/hooks/useVisibleColumns";
import addModal from "./components/addModal.vue";
import batchAddModal from "./components/batchAddModal.vue";
import batchResultModal from "./components/batchResultModal.vue";
import batchOperateModal from "./components/batchOperateModal.vue";
import cardView from "./components/cardView.vue";
import listView from "./components/listView.vue";
import { useRouter } from "vue-router";
import ButtonGroup from "@renderer/components/ButtonGroup.vue";
import ColumnSelector from "@renderer/components/ColumnSelector.vue";
import { platformOptions } from "./data";
import SortButton from "./components/SortButton.vue";

import { useEventListener, useStorage } from "@vueuse/core";
import eventBus from "@renderer/utils/eventBus";
import { toLiveVideoPlayerPage } from "@renderer/utils/pages";
import { useAppConfig } from "@renderer/stores";
import showInput from "@renderer/components/showInput";
import { cloneDeep } from "lodash-es";

import type { RecorderAPI } from "@biliLive-tools/http/types/recorder.js";
import type { AppConfig, RecorderProfile } from "@biliLive-tools/types";

defineOptions({
  name: "recorder",
});

type SortField = "living" | "state" | "monitorStatus";
type LiveInfoItem = RecorderAPI["getLiveInfo"]["Resp"][number];
type RecorderItem = RecorderAPI["getRecorders"]["Resp"]["data"][number];
type LiveInfoCacheEntry = {
  data: LiveInfoItem;
  expiresAt: number;
};

const LIVE_INFO_CACHE_TTL = 20 * 60 * 1000;
const LIVE_INFO_CACHE_STORAGE_KEY = "recorder-live-info-cache";

// 列配置
const columnConfig = [
  { value: "channelId", label: "房间号" },
  { value: "owner", label: "主播名" },
  { value: "remark", label: "备注" },
  { value: "roomTitle", label: "标题" },
  { value: "living", label: "直播状态" },
  { value: "state", label: "录制状态" },
  { value: "recordParams", label: "录制参数" },
  { value: "lastRecordTime", label: "上次录制" },
  { value: "monitorStatus", label: "监听状态" },
  { value: "actions", label: "操作" },
];

// 使用可见列 hook
const { visibleColumns } = useVisibleColumns({
  columns: columnConfig,
  storageKey: "recorder-list-visible-columns",
});

const notice = useNotice();
const router = useRouter();
const recorderLocalParams = useStorage(
  "recorder",
  {
    view: "card",
    pageSize: 20,
    sortField: "" as SortField,
    sortDirection: "desc" as "asc" | "desc",
  },
  localStorage,
  { mergeDefaults: true },
);

const params = ref<Parameters<typeof recoderApi.infoList>[0]>({
  platform: undefined,
  status: undefined,
  name: undefined,
  autoCheck: undefined,
  page: 1,
});

const { appConfig } = storeToRefs(useAppConfig());
/** 当前选中的录制配置 id，空字符串表示默认配置 */
const currentProfileId = useStorage<string>("recorder-current-profile", "");

const profileOptions = computed(() => [
  { label: "默认配置", value: "" },
  ...(appConfig.value.recorderProfiles ?? []).map((profile) => ({
    label: profile.name,
    value: profile.id,
  })),
]);

/** 当前配置的录制参数，默认配置取全局 recorder */
const currentProfileConfig = computed(() => {
  if (!currentProfileId.value) return appConfig.value.recorder;
  return (
    (appConfig.value.recorderProfiles ?? []).find((p) => p.id === currentProfileId.value)?.config ??
    appConfig.value.recorder
  );
});

const statusOptions = ref([
  {
    label: "录制中",
    value: "recording",
  },
  {
    label: "空闲中",
    value: "idle",
  },
  {
    label: "检查错误",
    value: "check-error",
  },
  {
    label: "标题被屏蔽",
    value: "title-blocked",
  },
]);
const recordOptions = ref([
  {
    label: "自动",
    value: "1",
  },
  {
    label: "手动",
    value: "2",
  },
]);
const viewOptions = ref([
  {
    label: "卡片",
    value: "card",
  },
  {
    label: "列表",
    value: "list",
  },
]);
const viewComponent = computed(() => {
  switch (recorderLocalParams.value.view) {
    case "card":
      return cardView;
    case "list":
      return listView;
    default:
      return cardView;
  }
});

const sortField = ref<SortField>(recorderLocalParams.value.sortField);
const sortDirections = reactive({
  living:
    recorderLocalParams.value.sortField === "living"
      ? recorderLocalParams.value.sortDirection
      : "desc",
  state:
    recorderLocalParams.value.sortField === "state"
      ? recorderLocalParams.value.sortDirection
      : "desc",
  monitorStatus:
    recorderLocalParams.value.sortField === "monitorStatus"
      ? recorderLocalParams.value.sortDirection
      : "desc",
});

const handleSort = (field: SortField) => {
  if (sortField.value === field) {
    // 如果点击的是当前排序字段，则切换排序方向
    const newDirection = sortDirections[field] === "asc" ? "desc" : "asc";
    sortDirections[field] = newDirection;
    // 保存当前排序方向
    recorderLocalParams.value.sortDirection = newDirection;
  } else {
    // 如果点击的是新字段，使用该字段已保存的排序方向
    sortField.value = field;
    // 保存当前排序字段
    recorderLocalParams.value.sortField = field;
  }
  // 重新获取数据
  getList();
};

const recorderList = ref<RecorderAPI["getRecorders"]["Resp"]["data"]>([]);
const liveInfos = ref<Awaited<ReturnType<typeof recoderApi.getLiveInfo>>>([]);
const pagination = ref({
  pageCount: 0,
  itemCount: 0,
});

const readLiveInfoCache = (): Record<string, LiveInfoCacheEntry> => {
  const rawValue = localStorage.getItem(LIVE_INFO_CACHE_STORAGE_KEY);
  if (!rawValue) return {};

  try {
    const parsedValue = JSON.parse(rawValue);
    return parsedValue && typeof parsedValue === "object" ? parsedValue : {};
  } catch {
    localStorage.removeItem(LIVE_INFO_CACHE_STORAGE_KEY);
    return {};
  }
};

const writeLiveInfoCache = (cache: Record<string, LiveInfoCacheEntry>) => {
  localStorage.setItem(LIVE_INFO_CACHE_STORAGE_KEY, JSON.stringify(cache));
};

const getValidCachedLiveInfo = (recorderId: string) => {
  const liveInfoCache = readLiveInfoCache();
  const cacheEntry = liveInfoCache[recorderId];
  if (!cacheEntry) return undefined;
  if (cacheEntry.expiresAt > Date.now()) {
    return cacheEntry.data;
  }

  const nextCache = { ...liveInfoCache };
  delete nextCache[recorderId];
  writeLiveInfoCache(nextCache);
  return undefined;
};

const updateLiveInfoCache = (recorders: RecorderItem[], items: LiveInfoItem[]) => {
  if (recorders.length === 0 || items.length === 0) return;

  const itemsByChannelId = new Map(items.map((item) => [item.channelId, item]));
  const nextCache = { ...readLiveInfoCache() };
  const expiresAt = Date.now() + LIVE_INFO_CACHE_TTL;
  let changed = false;

  recorders.forEach((recorder) => {
    const liveInfo = itemsByChannelId.get(recorder.channelId);
    if (!liveInfo) return;
    nextCache[recorder.id] = {
      data: liveInfo,
      expiresAt,
    };
    changed = true;
  });

  if (changed) {
    writeLiveInfoCache(nextCache);
  }
};

const mergeLiveInfos = (recorders: RecorderItem[], ...sources: LiveInfoItem[][]) => {
  const liveInfoByChannelId = new Map<string, LiveInfoItem>();

  sources.flat().forEach((item) => {
    liveInfoByChannelId.set(item.channelId, item);
  });

  return recorders
    .map((recorder) => liveInfoByChannelId.get(recorder.channelId))
    .filter((item): item is LiveInfoItem => Boolean(item));
};

const list = computed(() => {
  // 后端已经处理了排序，前端只需要合并直播信息
  const mappedList = recorderList.value.map((item) => {
    const liveInfo = liveInfos.value.find((liveInfo) => liveInfo.channelId === item.channelId);
    return {
      ...item,
      cover: item?.liveInfo?.cover || liveInfo?.cover,
      owner: item?.liveInfo?.owner || liveInfo?.owner,
      avatar: item?.liveInfo?.avatar || liveInfo?.avatar || item?.extra?.avatar,
      roomTitle: item?.liveInfo?.title || liveInfo?.title,
      living: item?.liveInfo?.living ?? liveInfo?.living,
      area: item?.liveInfo?.area || liveInfo?.area,
    };
  });

  if (!sortField.value) return mappedList;

  return [...mappedList].sort((a, b) => {
    let comparison = 0;
    const currentDirection = sortDirections[sortField.value];

    if (sortField.value === "living") {
      comparison = a.living === b.living ? 0 : a.living ? -1 : 1;
    }

    return currentDirection === "asc" ? -comparison : comparison;
  });
});

const getList = async () => {
  const result = await recoderApi.infoList({
    ...params.value,
    profileId: currentProfileId.value,
    pageSize: recorderLocalParams.value.pageSize,
    sortField: sortField.value || undefined,
    sortDirection: recorderLocalParams.value.sortDirection,
  });
  recorderList.value = result.data;
  pagination.value = {
    pageCount: Math.ceil(result.pagination.total / result.pagination.pageSize),
    itemCount: result.pagination.total,
  };
  if (
    params.value.page &&
    pagination.value.pageCount &&
    params.value.page > pagination.value.pageCount
  ) {
    params.value.page = pagination.value.pageCount;
  }
};

// 切换配置时重置分页并重新拉取列表与直播状态
watch(currentProfileId, async () => {
  params.value.page = 1;
  await getList();
  await getLiveInfo(false);
});

// 当前配置被删除或失效时回退到默认配置
watch(
  () => appConfig.value.recorderProfiles,
  (profiles) => {
    if (currentProfileId.value && !(profiles ?? []).some((p) => p.id === currentProfileId.value)) {
      currentProfileId.value = "";
    }
  },
);

const addModalVisible = ref(false);
const batchAddModalVisible = ref(false);
const batchResultModalVisible = ref(false);
const batchParseResults = ref<any[]>([]);
const batchOperateModalVisible = ref(false);

const add = async () => {
  editId.value = "";
  addModalVisible.value = true;
};

const batchAdd = async () => {
  batchAddModalVisible.value = true;
};

const batchOperate = async () => {
  batchOperateModalVisible.value = true;
};

const confirm = useConfirm();
const remove = async (id: string) => {
  const [status, removeHistory] = await confirm.warning({
    content: "是否确认删除录制？",
    showCheckbox: true,
    checkboxText: "删除录制历史",
  });
  if (!status) return;

  await recoderApi.remove(id, removeHistory);
  getList();
};

const appConfigStore = useAppConfig();

const saveProfiles = async (profiles: AppConfig["recorderProfiles"]) => {
  await appConfigStore.set("recorderProfiles", profiles ?? []);
};

const createProfile = async () => {
  const name = await showInput({ title: "新建配置", placeholder: "配置名称" });
  const profileName = name?.trim();
  if (!profileName) return;

  const profiles = cloneDeep(appConfig.value.recorderProfiles ?? []);
  if (profiles.some((p) => p.name === profileName)) {
    notice.error({ title: "配置名称已存在" });
    return;
  }

  const profile: RecorderProfile = {
    id: crypto.randomUUID(),
    name: profileName,
    config: cloneDeep(currentProfileConfig.value),
  };
  profiles.push(profile);
  await saveProfiles(profiles);
  currentProfileId.value = profile.id;
  notice.success({ title: `已创建配置「${profileName}」` });
  await getList();
};

const renameProfile = async () => {
  if (!currentProfileId.value) return;
  const profiles = cloneDeep(appConfig.value.recorderProfiles ?? []);
  const target = profiles.find((p) => p.id === currentProfileId.value);
  if (!target) return;

  const name = await showInput({ title: "重命名配置", defaultValue: target.name });
  const profileName = name?.trim();
  if (!profileName || profileName === target.name) return;
  if (profiles.some((p) => p.id !== target.id && p.name === profileName)) {
    notice.error({ title: "配置名称已存在" });
    return;
  }

  target.name = profileName;
  await saveProfiles(profiles);
  notice.success({ title: "已重命名配置" });
};

const removeProfile = async () => {
  if (!currentProfileId.value) return;
  const profile = (appConfig.value.recorderProfiles ?? []).find(
    (p) => p.id === currentProfileId.value,
  );
  if (!profile) return;

  const result = await recoderApi.infoList({
    profileId: currentProfileId.value,
    page: 1,
    pageSize: 9999,
  });
  const count = result.pagination.total;
  const [status] = await confirm.warning({
    title: "删除配置",
    content:
      count > 0
        ? `配置「${profile.name}」下有 ${count} 个直播间，将一并删除，是否继续？`
        : `确定删除配置「${profile.name}」？`,
  });
  if (!status) return;

  for (const item of result.data) {
    await recoderApi.remove(item.id);
  }
  const profiles = cloneDeep(appConfig.value.recorderProfiles ?? []).filter(
    (p) => p.id !== profile.id,
  );
  await saveProfiles(profiles);
  currentProfileId.value = "";
  notice.success({ title: "配置已删除" });
  await getList();
};

const startRecord = async (id: string) => {
  await recoderApi.startRecord(id);
  getList();
};

const stopRecord = async (id: string) => {
  await recoderApi.stopRecord(id);
  getList();
};

const cut = async (id: string) => {
  await recoderApi.cut(id);
};

const startMonitor = async (id: string) => {
  await recoderApi.update(id, { id, disableAutoCheck: false } as any);
  notice.success({
    title: "已开始监控",
  });
  await recoderApi.startRecord(id);
  getList();
};

const stopMonitor = async (id: string) => {
  await recoderApi.update(id, { id, disableAutoCheck: true } as any);
  notice.success({
    title: "已停止监控",
  });
  getList();
};

const editId = ref("");
const edit = async (id: string) => {
  editId.value = id;
  addModalVisible.value = true;
};

/**
 * 打开直播间
 * @param id 内部直播间id
 * @param owner 直播间主人名
 */
const open = async (id: string, owner: string) => {
  const info = await refresh(id, false);
  if (info?.living === false) {
    notice.warning({
      title: "直播间未开播",
    });
    return;
  }
  toLiveVideoPlayerPage({
    liveId: id,
    owner: owner,
  });
};

const getLiveInfo = async (forceRequest: boolean = false) => {
  if (recorderList.value.length === 0) {
    liveInfos.value = [];
    return;
  }

  const currentRecorders = recorderList.value;

  if (forceRequest) {
    const fetchedInfos = await recoderApi.getLiveInfo(
      currentRecorders.map((item) => item.id),
      true,
    );
    updateLiveInfoCache(currentRecorders, fetchedInfos);
    liveInfos.value = mergeLiveInfos(currentRecorders, fetchedInfos);
    return;
  }

  const cachedInfos: LiveInfoItem[] = [];
  const missingRecorders: RecorderItem[] = [];

  currentRecorders.forEach((recorder) => {
    const cachedLiveInfo = getValidCachedLiveInfo(recorder.id);
    if (cachedLiveInfo) {
      cachedInfos.push(cachedLiveInfo);
      return;
    }
    missingRecorders.push(recorder);
  });

  let fetchedInfos: LiveInfoItem[] = [];
  if (missingRecorders.length > 0) {
    fetchedInfos = await recoderApi.getLiveInfo(
      missingRecorders.map((item) => item.id),
      false,
    );
    updateLiveInfoCache(missingRecorders, fetchedInfos);
  }

  liveInfos.value = mergeLiveInfos(currentRecorders, cachedInfos, fetchedInfos);
};

// 刷新单个直播间信息
const refresh = async (id: string, showNotification: boolean = true) => {
  const recorder = recorderList.value.find((item) => item.id === id);
  if (!recorder) return;

  const data = await recoderApi.getLiveInfo([id], true);
  const refreshedLiveInfo = data.find((item) => item.channelId === recorder.channelId) || data[0];

  if (refreshedLiveInfo) {
    updateLiveInfoCache([recorder], [refreshedLiveInfo]);
    liveInfos.value = mergeLiveInfos(
      recorderList.value,
      liveInfos.value.filter((item) => item.channelId !== recorder.channelId),
      [refreshedLiveInfo],
    );
  }
  if (showNotification) {
    notice.success({
      title: "刷新成功",
    });
  }
  return refreshedLiveInfo;
};

const handleModalClose = () => {
  // 仅在添加时刷新列表
  if (!editId.value) {
    init();
  }
};

const handleBatchParsed = (results: any[]) => {
  batchParseResults.value = results;
  batchResultModalVisible.value = true;
};

const handleBatchCompleted = () => {
  // 刷新列表
  init();
};

const handleBatchOperateCompleted = async () => {
  // 刷新列表
  await getList();
};

const init = async () => {
  await getList();
  getLiveInfo(false);
};

init();

let intervalId: NodeJS.Timeout | null = null;

function createInterval() {
  if (intervalId) return;
  const interval = window.isWeb ? 2000 : 1000;
  intervalId = setInterval(() => {
    getList();
  }, interval);
}

function cleanInterval() {
  intervalId && clearInterval(intervalId);
  intervalId = null;
}

onDeactivated(() => {
  cleanInterval();
});

onActivated(() => {
  createInterval();
  getLiveInfo(false);
});

// 在模块失活时清除定时器
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cleanInterval();
  });
}

function handleVisibilityChange() {
  if (document.visibilityState === "hidden") {
    cleanInterval();
  } else {
    createInterval();
  }
}

useEventListener(document, "visibilitychange", () => {
  handleVisibilityChange();
});

const isWeb = ref(window.isWeb);

/**
 * 打开录制文件夹
 * @param id 录制器ID
 * @param recordingPath 录制文件路径
 */
const openSavePath = async (id: string, recordingPath?: string) => {
  if (recordingPath) {
    await window.api.openPath(window.path.dirname(recordingPath));
    return;
  }

  try {
    const { folderPath } = await recoderApi.getRecentRecordFolder(id);
    await window.api.openPath(folderPath);
  } catch (error: any) {
    notice.error({
      title: error?.message,
    });
  }
};

const toWebhook = (channelId: string) => {
  eventBus.emit("open-setting-dialog", {
    tab: "webhook",
    extra: {
      roomId: channelId,
    },
  });
};

/**
 * 查看直播记录
 * @param item 主播信息
 */
const viewHistory = (item: any) => {
  router.push({
    path: "/liveHistory",
    query: {
      id: item.id,
      channelId: item.channelId,
      platform: item.providerId,
      name: item.owner,
    },
  });
};

const viewStreamerDetail = (item: any) => {
  router.push({
    path: "/streamerDetail",
    query: {
      recorderId: item.id,
      name: item.owner,
    },
  });
};

const handlePageChange = (page: number) => {
  params.value.page = page;
  getList();
};

const handlePageSizeChange = (pageSize: number) => {
  recorderLocalParams.value.pageSize = pageSize;
  params.value.page = 1;
  getList();
};
const pageSizeOptions = ref([
  {
    label: "10条/页",
    value: 10,
  },
  {
    label: "20条/页",
    value: 20,
  },
  {
    label: "30条/页",
    value: 30,
  },
  {
    label: "40条/页",
    value: 40,
  },
  {
    label: "50条/页",
    value: 50,
  },
  {
    label: "100条/页",
    value: 100,
  },
]);

const handleSortFieldChange = (field: string) => {
  sortField.value = field as SortField;
  recorderLocalParams.value.sortField = field as SortField;
  getList();
};

const handleSortDirectionChange = (direction: "asc" | "desc") => {
  recorderLocalParams.value.sortDirection = direction;
  if (sortField.value === "living") {
    sortDirections.living = direction;
  } else if (sortField.value === "state") {
    sortDirections.state = direction;
  } else if (sortField.value === "monitorStatus") {
    sortDirections.monitorStatus = direction;
  }
  getList();
};

const actionBtns = ref([
  { label: "批量添加", key: "batchAdd" },
  { label: "批量操作", key: "batchOperate" },
]);
const handleActionClick = (key?: string | number) => {
  switch (key) {
    case "batchAdd":
      batchAdd();
      break;
    case "batchOperate":
      batchOperate();
      break;
    case undefined:
      add();
      break;
  }
};
</script>

<style scoped lang="less">
.section-container {
  display: flex;
  gap: 2px;
  flex-direction: column;
  .section {
    padding: 5px 10px;
    cursor: pointer;
    display: inline-block;
    &:hover {
      background-color: var(--bg-hover);
    }

    &.section-danger {
      color: var(--color-danger-text);
    }
  }
}
.filter-container {
  display: flex;
  align-items: center;
  gap: 10px;
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--n-color);
  padding-bottom: 15px;
}
@media (max-width: 1024px) {
  .filter-container {
    flex-wrap: wrap;
  }
}

.divider {
  height: 1px;
  background-color: var(--bg-hover);
  margin: 4px 0;
}
.sort-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
