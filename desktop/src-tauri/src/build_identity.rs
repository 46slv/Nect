use serde::Serialize;

#[derive(Clone, Debug)]
pub struct PortableBuildInfo {
    pub version: &'static str,
    pub commit: Option<String>,
    pub is_release_build: bool,
}

impl PortableBuildInfo {
    pub fn commit_text(&self) -> String {
        self.commit.clone().unwrap_or_default()
    }

    pub fn short_commit(&self) -> String {
        self.commit
            .as_deref()
            .filter(|value| is_release_commit(value))
            .map(|value| value[..8].to_string())
            .unwrap_or_default()
    }
}

fn is_release_commit(value: &str) -> bool {
    value.len() == 40
        && value
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BuildIdentity {
    authority: &'static str,
    integrity: &'static str,
    app_id: &'static str,
    app_version: &'static str,
    commit: Option<&'static str>,
    short_commit: Option<String>,
    is_release_build: bool,
    build_id: Option<&'static str>,
    build_flavor: &'static str,
    asset_mode: &'static str,
    runtime_isolation: &'static str,
    target: Option<&'static str>,
    channel: Option<&'static str>,
    channel_authority: &'static str,
    package_kind: &'static str,
    package_authority: &'static str,
}

impl BuildIdentity {
    pub fn compiled(app_id: &str, version: Option<&str>, isolated: bool) -> Self {
        let commit = option_env!("NECT_BUILD_COMMIT").filter(|value| !value.is_empty());
        let integrity = if app_id == "com.nect.svg" && version == Some(env!("CARGO_PKG_VERSION")) {
            "verified"
        } else {
            "invalid"
        };
        let build_flavor = if cfg!(feature = "recovery-acceptance-test") {
            "recovery-acceptance-test"
        } else {
            "normal"
        };
        // Tauri's CLI enables the `tauri/custom-protocol` dependency feature for
        // production builds instead of this crate's same-named feature. Read the
        // runtime's own production/dev decision so release EXEs are not
        // misclassified as dev-server builds (which disabled the portable updater).
        let asset_mode = if !tauri::is_dev() {
            "static"
        } else {
            "dev-server"
        };
        let runtime_isolation = if isolated {
            "acceptance-isolated"
        } else {
            "ordinary"
        };
        let commit_valid = commit.is_some_and(is_release_commit);
        let is_release_build = integrity == "verified"
            && commit_valid
            && build_flavor == "normal"
            && asset_mode == "static"
            && runtime_isolation == "ordinary";
        Self {
            authority: "native",
            integrity,
            app_id: "com.nect.svg",
            app_version: env!("CARGO_PKG_VERSION"),
            commit,
            short_commit: commit
                .filter(|_| commit_valid)
                .map(|value| value[..8].to_string()),
            is_release_build,
            build_id: commit,
            build_flavor,
            asset_mode,
            runtime_isolation,
            target: option_env!("NECT_BUILD_TARGET"),
            channel: None,
            channel_authority: "unknown",
            package_kind: "unknown",
            package_authority: "unknown",
        }
    }

    pub fn portable_build_info(&self) -> PortableBuildInfo {
        PortableBuildInfo {
            version: self.app_version,
            commit: self.commit.map(str::to_string),
            is_release_build: self.is_release_build,
        }
    }
}

#[tauri::command]
pub fn query_build_identity(identity: tauri::State<'_, BuildIdentity>) -> BuildIdentity {
    identity.inner().clone()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn native_context_mismatch_is_invalid_without_crashing() {
        assert_eq!(
            BuildIdentity::compiled("other", Some(env!("CARGO_PKG_VERSION")), false).integrity,
            "invalid"
        );
        assert_eq!(
            BuildIdentity::compiled("com.nect.svg", None, false).integrity,
            "invalid"
        );
        assert_eq!(
            BuildIdentity::compiled("com.nect.svg", Some("999.0.0"), false).integrity,
            "invalid"
        );
    }
    #[test]
    fn isolation_is_independent_of_build_flavor_and_channel_package_provenance() {
        let identity =
            BuildIdentity::compiled("com.nect.svg", Some(env!("CARGO_PKG_VERSION")), true);
        assert_eq!(identity.integrity, "verified");
        assert_eq!(identity.runtime_isolation, "acceptance-isolated");
        assert_eq!(identity.channel, None);
        assert_eq!(identity.channel_authority, "unknown");
        assert_eq!(identity.package_kind, "unknown");
        assert_eq!(identity.package_authority, "unknown");
    }
    #[test]
    fn integrity_is_invalid_for_mismatched_app_id() {
        assert_eq!(
            BuildIdentity::compiled("other", Some(env!("CARGO_PKG_VERSION")), false).integrity,
            "invalid"
        );
    }

    #[test]
    fn release_build_requires_static_ordinary_verified_ci_commit() {
        let identity =
            BuildIdentity::compiled("com.nect.svg", Some(env!("CARGO_PKG_VERSION")), false);
        let expected = !tauri::is_dev()
            && !cfg!(feature = "recovery-acceptance-test")
            && option_env!("GITHUB_ACTIONS") == Some("true")
            && option_env!("GITHUB_SHA").is_some_and(is_release_commit);
        assert_eq!(identity.is_release_build, expected);
        assert_eq!(
            identity.asset_mode,
            if tauri::is_dev() {
                "dev-server"
            } else {
                "static"
            }
        );
        let expected_short_commit = (option_env!("GITHUB_ACTIONS") == Some("true"))
            .then(|| option_env!("GITHUB_SHA"))
            .flatten()
            .filter(|commit| is_release_commit(commit))
            .map(|commit| &commit[..8]);
        assert_eq!(identity.short_commit.as_deref(), expected_short_commit);
        let isolated =
            BuildIdentity::compiled("com.nect.svg", Some(env!("CARGO_PKG_VERSION")), true);
        assert!(!isolated.is_release_build);
        let invalid = BuildIdentity::compiled("other", Some(env!("CARGO_PKG_VERSION")), false);
        assert!(!invalid.is_release_build);
    }

    #[test]
    fn compiled_commit_matches_the_ci_receipt_source_or_is_unknown() {
        let identity =
            BuildIdentity::compiled("com.nect.svg", Some(env!("CARGO_PKG_VERSION")), false);
        let expected = if option_env!("GITHUB_ACTIONS") == Some("true") {
            option_env!("GITHUB_SHA")
        } else {
            None
        };
        assert_eq!(identity.commit, expected);
        assert_eq!(identity.build_id, expected);
    }
}
