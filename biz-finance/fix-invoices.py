import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('39.106.216.73', username='root', password='Hcy200207')

# Read current file
stdin, stdout, stderr = ssh.exec_command('cat /opt/biz-finance/apps/server/src/index.ts')
content = stdout.read().decode()

# Fix invoice data - change type from SALES/PURCHASE to OUTPUT/INPUT
content = content.replace("type: 'SALES'", "type: 'OUTPUT'")
content = content.replace("type: 'PURCHASE'", "type: 'INPUT'")

# Fix invoice status - change PAID/PENDING to RECEIVED/DRAFT
content = content.replace("status: 'PAID'", "status: 'RECEIVED'")
content = content.replace("status: 'PENDING'", "status: 'DRAFT'")

# Fix invoice data structure - add nested customer/supplier objects
old_invoices = """const invoices = [
  { id: '1', number: 'INV-2024-001', type: 'OUTPUT', status: 'RECEIVED', date: '2024-01-15', amount: 50000, taxAmount: 6500, totalAmount: 56500, customerId: '1', customerName: '北京科技有限公司', createdAt: '2024-01-15' },
  { id: '2', number: 'INV-2024-002', type: 'OUTPUT', status: 'DRAFT', date: '2024-02-20', amount: 30000, taxAmount: 3900, totalAmount: 33900, customerId: '2', customerName: '上海贸易有限公司', createdAt: '2024-02-20' },
  { id: '3', number: 'INV-2024-003', type: 'INPUT', status: 'RECEIVED', date: '2024-03-10', amount: 20000, taxAmount: 2600, totalAmount: 22600, supplierId: '1', supplierName: '原材料供应商A', createdAt: '2024-03-10' },
];"""

new_invoices = """const invoices = [
  { id: '1', number: 'INV-2024-001', type: 'OUTPUT', status: 'RECEIVED', date: '2024-01-15', amount: 50000, taxAmount: 6500, totalAmount: 56500, customerId: '1', customer: { id: '1', name: '北京科技有限公司' }, createdAt: '2024-01-15' },
  { id: '2', number: 'INV-2024-002', type: 'OUTPUT', status: 'DRAFT', date: '2024-02-20', amount: 30000, taxAmount: 3900, totalAmount: 33900, customerId: '2', customer: { id: '2', name: '上海贸易有限公司' }, createdAt: '2024-02-20' },
  { id: '3', number: 'INV-2024-003', type: 'INPUT', status: 'RECEIVED', date: '2024-03-10', amount: 20000, taxAmount: 2600, totalAmount: 22600, supplierId: '1', supplier: { id: '1', name: '原材料供应商A' }, createdAt: '2024-03-10' },
];"""

content = content.replace(old_invoices, new_invoices)

# Write back
ssh.exec_command(f'cat > /opt/biz-finance/apps/server/src/index.ts << \'ENDOFFILE\'\n{content}\nENDOFFILE')

# Restart PM2
stdin, stdout, stderr = ssh.exec_command('cd /opt/biz-finance && pm2 restart biz-finance-server')
print(stdout.read().decode())
print(stderr.read().decode())

ssh.close()
print("Done! Server updated.")
