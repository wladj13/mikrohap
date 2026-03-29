from fastapi import APIRouter, Depends, HTTPException
from .auth import get_current_user
import paramiko, os, re

router = APIRouter()

MIKROTIK_IP = os.getenv("MIKROTIK_IP", "192.168.42.10")
MIKROTIK_USER = os.getenv("MIKROTIK_USER", "admin")
MIKROTIK_PASSWORD = os.getenv("MIKROTIK_PASSWORD", "admin")

def run_command(command: str) -> str:
    try:
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        client.connect(MIKROTIK_IP, port=22, username=MIKROTIK_USER,
                       password=MIKROTIK_PASSWORD, timeout=8)
        stdin, stdout, stderr = client.exec_command(command)
        result = stdout.read().decode("utf-8", errors="replace")
        client.close()
        return result.strip()
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"MikroTik no disponible: {str(e)}")

def parse_kv(text):
    out = {}
    for line in text.split("\n"):
        m = re.match(r"^\s*([\w\-]+)\s*:\s*(.+)$", line.strip())
        if m:
            out[m.group(1)] = m.group(2).strip()
    return out

def parse_stats(stats_text):
    """Parse /interface print stats — numbers may have internal spaces like '20 785 269'"""
    stats = {}
    for line in stats_text.split("\n"):
        if not re.match(r"^\s*\d", line):
            continue
        # Split on 3+ spaces to separate columns (numbers within a column have 1 space)
        cols = re.split(r"\s{3,}", line.strip())
        if len(cols) < 3:
            continue
        # First col: "0 R name" or "0   name" — last word is the name
        name_col = cols[0].strip()
        name = name_col.split()[-1]  # last token = interface name
        if not re.match(r"[\w\-\.]+", name):
            continue
        rx = re.sub(r"\s", "", cols[1]) if len(cols) > 1 else "0"
        tx = re.sub(r"\s", "", cols[2]) if len(cols) > 2 else "0"
        if rx.isdigit() and tx.isdigit():
            stats[name] = {"rx-byte": rx, "tx-byte": tx}
    return stats

def parse_interfaces(iface_text, stats_text):
    stats = parse_stats(stats_text)
    ifaces = []
    for line in iface_text.split("\n"):
        if not re.match(r"^\s*\d", line):
            continue
        # Pattern: index flags name type mtu
        m = re.match(r"^\s*(\d+)\s+([A-Z ]*?)\s+([\w\-\.\/]+)\s+([\w\-]+)\s+(\d+)", line)
        if not m:
            continue
        flags = m.group(2).strip()
        name = m.group(3).strip()
        s = stats.get(name, {})
        ifaces.append({
            "index": int(m.group(1)),
            "running": "R" in flags,
            "disabled": "X" in flags,
            "name": name,
            "type": m.group(4),
            "mtu": m.group(5),
            "rx-byte": s.get("rx-byte", "0"),
            "tx-byte": s.get("tx-byte", "0"),
        })
    return ifaces

@router.get("/resources")
async def get_resources(user: str = Depends(get_current_user)):
    raw = run_command("/system resource print")
    return parse_kv(raw)

@router.get("/interfaces")
async def get_interfaces(user: str = Depends(get_current_user)):
    iface_text = run_command("/interface print")
    try:
        stats_text = run_command("/interface print stats")
    except Exception:
        stats_text = ""
    return parse_interfaces(iface_text, stats_text)

@router.get("/status")
async def get_status(user: str = Depends(get_current_user)):
    return {
        "identity": run_command("/system identity print"),
        "resources": run_command("/system resource print"),
        "interfaces": run_command("/interface print"),
    }

@router.get("/ip/addresses")
async def get_ip_addresses(user: str = Depends(get_current_user)):
    return {"data": run_command("/ip address print")}
