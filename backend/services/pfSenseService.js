const { NodeSSH } = require("node-ssh");
const ssh = new NodeSSH();

const pfSenseConfig = {
  host: process.env.PFSENSE_HOST || "192.168.126.4",
  username: process.env.PFSENSE_USER || "root",
  password: process.env.PFSENSE_PASSWORD || "pfsense",
  readyTimeout: 30000,
};

/**
 * Mở kết nối SSH dùng chung (hoặc kết nối mới nếu chưa có)
 */
async function getConnection() {
  if (!ssh.isConnected()) {
    await ssh.connect(pfSenseConfig);
    // Bắt lỗi kết nối để Nodejs không bị crash nếu pfSense sập nguồn
    if (ssh.connection) {
       ssh.connection.on('error', (err) => {
         console.warn("[pfSense WARNING] Kết nối SSH bị ngắt:", err.message);
       });
    }
  }
  return ssh;
}

/**
 * Thực thi lệnh trên pfSense
 */
async function executeCommand(command) {
  try {
    const connection = await getConnection();
    const result = await connection.execCommand(command);
    if (result.stderr) {
      console.warn(`[pfSense WARNING]: ${result.stderr}`);
    }
    return { success: true, output: result.stdout };
  } catch (err) {
    console.error(`[pfSense ERROR] Command failed: ${command}`, err);
    throw new Error(`Command failed: ${err.message}`);
  }
}

/**
 * Block một IP trên pfSense (Sử dụng easyrule)
 * (Ghi chú: easyrule mong muốn chỉ định interface. Ví dụ mặc định là 'wan' hoặc 'lan'. 
 * Nếu cấu hình local mạng là LAN, ta sửa lại)
 */
async function blockIp(ip) {
  // Lệnh easyrule: easyrule block <interface> <ip>
  // Chạy thẳng lệnh easyrule block lan và thêm pfctl -k để kill states
  return await executeCommand(`easyrule block lan ${ip}; pfctl -k ${ip}`);
}

/**
 * Unblock một IP
 */
async function unblockIp(ip) {
  // Lệnh đúng là easyrule unblock <ip>. Thêm xoá trực tiếp pfctl alias đề phòng.
  return await executeCommand(`easyrule unblock ${ip}; pfctl -t EasyRuleBlockHostsLAN -T delete ${ip}; pfctl -t EasyRuleBlockHosts -T delete ${ip}`);
}

/**
 * Chặn một web (domain) - Ví dụ sử dụng việc thêm domain vào alias
 * Chú ý: Cấu hình alias "Blocked_Domains" cần được tạo sẵn trước trên pfSense
 * và áp dụng một Rule chặn từ IP nội bộ tới các destination trong "Blocked_Domains".
 */
async function blockDomain(domain) {
  return await executeCommand(`pfctl -t Blocked_Domains -T add ${domain}`);
}

/**
 * Mở chặn một web (domain)
 */
async function unblockDomain(domain) {
  // Vì các Domain lớn (Youtube/Google) dùng CDN đổi IP liên tục, 
  // xoá theo tên miền dễ bị sót IP ảo. Để Demo mượt mà 100%, ta Flush sạch cái Rọ.
  return await executeCommand(`pfctl -t Blocked_Domains -T flush`);
}

/**
 * Chặn cả một dải mạng (Subnet / VLAN)
 */
async function blockSubnet(subnet) {
  return await executeCommand(`pfctl -t Blocked_Subnets -T add ${subnet}`);
}

/**
 * Mở chặn Subnet
 */
async function unblockSubnet(subnet) {
  return await executeCommand(`pfctl -t Blocked_Subnets -T delete ${subnet}`);
}

/**
 * Gán IP tĩnh vào DHCP Server của pfSense
 * Hàm tạo script PHP và ném thẳng vào crontab / shell của pfSense để config.
 */
async function addDhcpMapping(mac, ip, hostname) {
  if (!mac || !ip) return;
  const safeMac = mac.replace(/[^a-fA-F0-9:]/g, "");
  const safeIp = ip.replace(/[^0-9\.]/g, "");
  const safeHost = (hostname || "PC").replace(/[^a-zA-Z0-9\-]/g, "");

  const phpScript = `
require_once("config.inc");
require_once("interfaces.inc");
require_once("services.inc");

$interface = "lan";
if (!is_array($config['dhcpd'][$interface]['staticmap'])) {
    $config['dhcpd'][$interface]['staticmap'] = array();
}
$a_maps = &$config['dhcpd'][$interface]['staticmap'];

$mac = "${safeMac}";
$ip = "${safeIp}";
$hostname = "${safeHost}";

foreach ($a_maps as $idx => $map) {
    if ($map['mac'] == $mac || $map['ipaddr'] == $ip) {
        unset($a_maps[$idx]);
    }
}
$a_maps[] = array("mac" => $mac, "ipaddr" => $ip, "hostname" => $hostname, "descr" => "LMS Auto Mapping");

write_config("LMS: Added DHCP mapping for $hostname");
services_dhcpd_configure();
echo "Success";
  `;

  const command = `cat << 'EOF' > /tmp/add_dhcp.php\n${phpScript}\nEOF\n/usr/local/bin/php /tmp/add_dhcp.php`;
  return await executeCommand(command);
}

module.exports = {
  getConnection,
  executeCommand,
  blockIp,
  unblockIp,
  blockDomain,
  unblockDomain,
  blockSubnet,
  unblockSubnet,
  addDhcpMapping,
};
