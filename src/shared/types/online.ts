/** 云存档上传包：由主进程导出的整份数据库快照，压缩后交给渲染进程上传。 */
export interface CloudArchivePack {
  /** 带魔数前缀的 gzip + base64 存档，直接作为 payload 字段提交。 */
  archive: string;
  /** 原始数据库字节数，用于界面展示。 */
  bytes: number;
  /** 压缩后的字节数，用于界面展示。 */
  packedBytes: number;
}

/** 云端账号的最小信息，昵称只在界面展示。 */
export interface CloudAccount {
  username: string;
  nickname: string;
}
