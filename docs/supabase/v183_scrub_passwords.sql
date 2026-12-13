-- V1.8.3: older app versions could copy typed passwords from the sign-in / profile boxes into the synced settings
-- (collectForm read every input). The app no longer does. Run once to remove any that were stored.
update public.settings
set data = jsonb_set(data, '{form}', (data->'form') - 'cloudPass' - 'acctPass' - 'kLockPass' - 'delPass' - 'cloudRecovery' - 'cloudUser' - 'acctName' - 'delWord')
where data ? 'form';
