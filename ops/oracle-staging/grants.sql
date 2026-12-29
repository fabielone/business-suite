-- Apply as the schema owner after the versioned migrations.
GRANT SELECT ON suite_schema_migrations,suite_users,businesses,memberships,membership_grants,business_modules TO business_suite_runtime;
GRANT SELECT,INSERT,UPDATE ON jobs,expenses,command_receipts TO business_suite_runtime;
GRANT SELECT,INSERT ON job_assignments TO business_suite_runtime;
GRANT INSERT ON audit_events TO business_suite_runtime;
GRANT SELECT,INSERT,UPDATE ON suite_spaces,suite_space_members,suite_invitations TO business_suite_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON suite_sessions TO business_suite_runtime;
GRANT SELECT,INSERT ON suite_space_commands,suite_space_audit TO business_suite_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON suite_automation_schedule TO business_suite_runtime;
GRANT SELECT,INSERT,UPDATE ON suite_intake_keys TO business_suite_runtime;
GRANT SELECT,INSERT,UPDATE ON suite_contacts,
    suite_deals,
    suite_projects,
    suite_expense_entries,
    suite_payments,
    suite_tasks,
    suite_referrals,
    suite_message_templates,
    suite_message_drafts,
    suite_automations,
    suite_automation_runs,
    suite_notifications,
    suite_companies,
    suite_time_entries TO business_suite_runtime;
GRANT SELECT,INSERT,UPDATE ON suite_order_shares TO business_suite_runtime;
