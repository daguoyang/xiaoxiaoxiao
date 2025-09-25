// 向后兼容 - 重定向到新数据包编解码器
import { PacketCodec } from "./PacketCodec";

export default class DataViewUtils {
    static getHeadData = PacketCodec.extractHeader;
    static decoding = PacketCodec.decode;
    static encoding = PacketCodec.encode;
}