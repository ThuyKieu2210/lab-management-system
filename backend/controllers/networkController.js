const { NodeSSH } = require("node-ssh");
const ssh = new NodeSSH();

const pfSenseConfig = {
  host: "192.168.126.4",
  username: "root",
  password: "pfsense",
};

async function connectSSH() {
  await ssh.connect(pfSenseConfig);
}

// ✅ CHỈ export function
exports.testPfSense = async (req, res) => {
  try {
    await connectSSH();

    const result = await ssh.execCommand("pfctl -sr");

    res.json({
      success: true,
      output: result.stdout,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};
