import { ls } from './ls';
import { pwd } from './pwd';
import { cd } from './cd';
import { mkdir } from './mkdir';
import { touch } from './touch';
import { clear } from './clear';
import { useradd } from './useradd';
import { groupadd } from './groupadd';
import { chmod } from './chmod';
import { chown } from './chown';
import { cat } from './cat';
import { rm } from './rm';
import { cp } from './cp';
import { mv } from './mv';
import { ln } from './ln';
import { rmdir } from './rmdir';
import { passwd } from './passwd';
import { usermod } from './usermod';
import { id } from './id';
import { groups } from './groups';
import { systemctl } from './systemctl';
import { journalctl } from './journalctl';
import { reboot } from './reboot';
import { su } from './su';
import { hostnamectl } from './hostnamectl';
import { ip } from './ip';
import { ping } from './ping';
import { nmcli } from './nmcli';
import { getenforce } from './getenforce';
import { setenforce } from './setenforce';
import { chcon } from './chcon';
import { restorecon } from './restorecon';
import { semanage } from './semanage';
import { lsblk } from './lsblk';
import { blkid } from './blkid';
import { fdisk } from './fdisk';
import { mkfs, mkfs_xfs, mkfs_ext4 } from './mkfs';
import { mount } from './mount';
import { umount } from './umount';
import { df } from './df';
import { pvcreate, vgcreate, lvcreate, lvextend, pvs, vgs, lvs } from './lvm';
import { echo } from './echo';
import { chage } from './chage';
import { ssh } from './ssh';
import { exit } from './exit';
import { grep } from './grep';
import { tar } from './tar';
import { firewall_cmd } from './firewall_cmd';
import { CommandHandler } from './types';

export const commands: Record<string, CommandHandler> = {
  ls, pwd, cd, mkdir, touch, clear,
  useradd, groupadd, chmod, chown, cat, rm,
  cp, mv, ln, rmdir, passwd, usermod, id, groups,
  systemctl, journalctl, reboot, su, hostnamectl, ip, ping, nmcli,
  getenforce, setenforce, chcon, restorecon, semanage,
  lsblk, blkid, fdisk, mkfs, "mkfs.xfs": mkfs_xfs, "mkfs.ext4": mkfs_ext4, mount, umount, df,
  pvcreate, vgcreate, lvcreate, lvextend, pvs, vgs, lvs, echo, chage, ssh, exit,
  grep, tar, "firewall-cmd": firewall_cmd
};
