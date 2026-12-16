package com.movviz.nx.mobile.ui.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.Surface
import androidx.tv.material3.Text
import com.movviz.nx.mobile.AppViewModel
import com.movviz.nx.mobile.BuildConfig
import com.movviz.nx.mobile.ui.theme.MovvizBrand
import com.movviz.nx.mobile.ui.theme.MovvizDown
import com.movviz.nx.mobile.ui.theme.MovvizInk
import com.movviz.nx.mobile.ui.theme.MovvizInkDim
import com.movviz.nx.mobile.ui.theme.MovvizInkSoft
import com.movviz.nx.mobile.ui.theme.MovvizOk
import com.movviz.nx.mobile.ui.theme.tvFocusLift
import com.movviz.nx.mobile.ui.theme.tvPointerClick
import com.movviz.nx.mobile.data.ApiResult
import kotlinx.coroutines.launch

/** Langue → libellé affiché — mêmes 7 valeurs que PREFERRED_AUDIO_LANGUAGES
 *  côté serveur (src/lib/userPrefs/languages.ts), traduites une fois ici
 *  puisque l'app TV n'a pas de système i18n (voir NavRail/LoginScreen —
 *  chaînes françaises en dur partout). */
private val AUDIO_LANGUAGE_LABELS = listOf(
    "auto" to "Auto",
    "fr" to "Français",
    "en" to "Anglais",
    "es" to "Espagnol",
    "de" to "Allemand",
    "it" to "Italien",
    "nl" to "Néerlandais",
)

@Composable
fun SettingsScreen(
    viewModel: AppViewModel,
    onLoggedOut: () -> Unit,
    // Cible D-pad « flèche bas depuis la NavRail » — attachée au titre
    // visible de la page. Ce repère est volontairement réel : depuis une
    // action basse, UP remonte d'abord ici et le scroll revient au sommet ;
    // seulement un second UP passe à la barre de navigation.
    entryFocusRequester: FocusRequester? = null,
) {
    val compactPortrait = LocalConfiguration.current.let { it.screenWidthDp < 600 && it.screenHeightDp > it.screenWidthDp }
    val serverUrl by viewModel.serverUrl.collectAsState()
    val currentUser by viewModel.currentUser.collectAsState()
    val userPrefs by viewModel.userPrefs.collectAsState()
    var headerFocused by remember { mutableStateOf(false) }
    var creatingUser by remember { mutableStateOf(false) }
    var newUsername by remember { mutableStateOf("") }
    var newPassword by remember { mutableStateOf("") }
    var createMessage by remember { mutableStateOf<String?>(null) }
    var createBusy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    // Déplié : pas de barre TV haute en surcouche — marges compactes, sans le
    // trou 96dp du haut.
    val narrow = compactPortrait || com.movviz.nx.mobile.ui.home.rememberUnfoldedLandscape()

    // Chargés à l'entrée sur l'écran plutôt qu'au niveau de MainScreen — ni
    // l'identité du compte ni les préférences de lecture ne sont utiles
    // ailleurs (Accueil/Recherche), pas la peine de les garder à jour en
    // permanence en arrière-plan.
    LaunchedEffect(Unit) {
        viewModel.loadCurrentUser()
        viewModel.loadUserPrefs()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            // top = 96dp : dégage la barre de nav flottante (68dp + marge)
            // sans qu'un padding posé plus haut, au niveau de MainScreen,
            // n'ajoute une bande de fond opaque au-dessus de tout le monde.
            .padding(start = if (narrow) 16.dp else 48.dp, top = if (narrow) 16.dp else 96.dp, end = if (narrow) 16.dp else 48.dp, bottom = if (compactPortrait) 24.dp else 40.dp),
    ) {
        Text(
            text = "Paramètres",
            style = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.onBackground),
            modifier = Modifier
                .let { if (entryFocusRequester != null) it.focusRequester(entryFocusRequester) else it }
                .background(if (headerFocused) Color.White.copy(alpha = 0.08f) else Color.Transparent, RoundedCornerShape(8.dp))
                .onFocusChanged { headerFocused = it.isFocused }
                .focusable()
                .padding(horizontal = 8.dp, vertical = 4.dp),
        )
        Spacer(modifier = Modifier.height(if (compactPortrait) 20.dp else 28.dp))

        if (BuildConfig.AUTO_UPDATE) {
            SettingsSection(title = "Mises à jour") {
                Text("Movviz NX ${BuildConfig.VERSION_NAME}", style = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.Bold, color = MovvizInk))
                Spacer(modifier = Modifier.height(5.dp))
                Text("Votre application reste à jour automatiquement.", style = TextStyle(fontSize = 12.sp, color = MovvizInkDim))
                Spacer(modifier = Modifier.height(14.dp))
                AutoUpdateToggle(viewModel)
                Spacer(modifier = Modifier.height(12.dp))
                SettingsButton(text = "Rechercher une mise à jour") { viewModel.requestUpdateCheck() }
                val updateCheckStatus by viewModel.updateCheckStatus.collectAsState()
                updateCheckStatus?.let {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(text = it, style = TextStyle(fontSize = 12.sp, color = MovvizOk))
                }
            }
            Spacer(modifier = Modifier.height(28.dp))
        }

        SettingsSection(title = "Compte") {
            InfoRow(label = "Utilisateur", value = currentUser?.username ?: "—")
            Spacer(modifier = Modifier.height(10.dp))
            Row {
                Text(
                    text = "Rôle",
                    style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MovvizInkDim),
                    modifier = Modifier.width(160.dp),
                )
                RolePill(role = currentUser?.role)
            }
            Spacer(modifier = Modifier.height(10.dp))
            InfoRow(label = "Serveur", value = serverUrl ?: "—")
            if (currentUser?.role == "admin") {
                Spacer(modifier = Modifier.height(18.dp))
                SettingsButton(text = if (creatingUser) "Annuler la création" else "Créer un utilisateur") {
                    creatingUser = !creatingUser
                    createMessage = null
                }
                if (creatingUser) {
                    Spacer(modifier = Modifier.height(14.dp))
                    Text("Le nouveau compte sera un utilisateur standard.", style = TextStyle(fontSize = 12.sp, color = MovvizInkDim))
                    Spacer(modifier = Modifier.height(10.dp))
                    SettingsTextField(value = newUsername, onValueChange = { newUsername = it; createMessage = null }, placeholder = "Nom d’utilisateur")
                    Spacer(modifier = Modifier.height(10.dp))
                    SettingsTextField(value = newPassword, onValueChange = { newPassword = it; createMessage = null }, placeholder = "Mot de passe (8 caractères minimum)", password = true)
                    Spacer(modifier = Modifier.height(12.dp))
                    SettingsButton(text = if (createBusy) "Création…" else "Créer le compte") {
                        if (createBusy || newUsername.trim().length < 3 || newPassword.length < 8) {
                            createMessage = "Nom : 3 caractères minimum. Mot de passe : 8 minimum."
                            return@SettingsButton
                        }
                        createBusy = true
                        scope.launch {
                            when (val result = viewModel.createUser(newUsername, newPassword)) {
                                is ApiResult.Success -> {
                                    createMessage = "Compte ${result.data.username} créé."
                                    newUsername = ""
                                    newPassword = ""
                                }
                                is ApiResult.Failure -> createMessage = result.message
                                ApiResult.Unauthorized -> createMessage = "Accès administrateur requis."
                            }
                            createBusy = false
                        }
                    }
                    createMessage?.let { message ->
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(message, style = TextStyle(fontSize = 12.sp, color = if (message.startsWith("Compte")) MovvizOk else MovvizDown))
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(28.dp))

        SettingsSection(title = "Lecture") {
            Text(
                text = "Langue audio par défaut",
                style = TextStyle(fontSize = 13.sp, color = MovvizInkSoft),
            )
            Spacer(modifier = Modifier.height(12.dp))
            // horizontalScroll plutôt qu'un Row nu : les 7 langues dépassent
            // la largeur de la carte (0.72f de l'écran), et un Row sans
            // scroll ni wrap laisse Compose écraser le dernier chip à une
            // largeur quasi nulle — son texte finit par passer à la ligne
            // caractère par caractère (bug confirmé en direct sur "Allemand").
            // Même pattern que la rangée de genres de la fiche titre
            // (TitleDetailScreen) qui déborde déjà horizontalement.
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                    .horizontalScroll(rememberScrollState())
                    .padding(bottom = 2.dp),
            ) {
                AUDIO_LANGUAGE_LABELS.forEach { (code, label) ->
                    LanguageChip(
                        label = label,
                        selected = (userPrefs?.preferredAudioLanguage ?: "auto") == code,
                        onClick = { viewModel.setPreferredAudioLanguage(code) },
                        focusRequester = null,
                    )
                }
            }
            Spacer(modifier = Modifier.height(18.dp))
            Text(
                text = "Sous-titres automatiques : démarrent dans la langue du profil (celle de l'interface) quand l'audio lu n'est pas dans cette langue. Réglage commun à toutes vos plateformes.",
                style = TextStyle(fontSize = 13.sp, color = MovvizInkSoft),
            )
            Spacer(modifier = Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                LanguageChip(
                    label = "Désactivés",
                    selected = userPrefs?.autoSubtitles != true,
                    onClick = { viewModel.setAutoSubtitles(false) },
                    focusRequester = null,
                )
                LanguageChip(
                    label = "Activés",
                    selected = userPrefs?.autoSubtitles == true,
                    onClick = { viewModel.setAutoSubtitles(true) },
                    focusRequester = null,
                )
            }
            Spacer(modifier = Modifier.height(18.dp))
            Text(
                text = "Enchaînements automatiques : désactivés par défaut. Réglages communs à toutes vos plateformes.",
                style = TextStyle(fontSize = 13.sp, color = MovvizInkSoft),
            )
            listOf(
                Triple("autoSkipIntro", "Passer l'intro automatiquement", userPrefs?.autoSkipIntro == true),
                Triple("autoSkipCredits", "Passer le générique automatiquement", userPrefs?.autoSkipCredits == true),
                Triple("autoNextEpisode", "Épisode suivant automatiquement", userPrefs?.autoNextEpisode == true),
            ).forEach { (key, label, on) ->
                Spacer(modifier = Modifier.height(12.dp))
                Text(text = label, style = TextStyle(fontSize = 14.sp, color = MovvizInkSoft))
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    LanguageChip(label = "Désactivé", selected = !on, onClick = { viewModel.setAutoPlayback(key, false) }, focusRequester = null)
                    LanguageChip(label = "Activé", selected = on, onClick = { viewModel.setAutoPlayback(key, true) }, focusRequester = null)
                }
            }
            Spacer(modifier = Modifier.height(18.dp))
            Text(
                text = "Son direct vers l'ampli (passthrough) : le DTS et le Dolby partent tels quels vers l'ampli ou la TV branché en HDMI, sans conversion. À couper si votre ampli reste muet. Réglage propre à cet appareil.",
                style = TextStyle(fontSize = 13.sp, color = MovvizInkSoft),
            )
            Spacer(modifier = Modifier.height(8.dp))
            val passthrough by viewModel.audioPassthroughEnabled.collectAsState()
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                LanguageChip(label = "Désactivé", selected = !passthrough, onClick = { viewModel.setAudioPassthroughEnabled(false) }, focusRequester = null)
                LanguageChip(label = "Activé", selected = passthrough, onClick = { viewModel.setAudioPassthroughEnabled(true) }, focusRequester = null)
            }
        }

        Spacer(modifier = Modifier.height(28.dp))

        SettingsSection(title = "À propos") {
            InfoRow(label = "Version", value = BuildConfig.VERSION_NAME)
            Spacer(modifier = Modifier.height(10.dp))
            InfoRow(label = "Application", value = "Movviz NX")
        }

        Spacer(modifier = Modifier.height(32.dp))

        SettingsButton(text = "Se déconnecter", dangerous = true) {
            viewModel.logout()
            onLoggedOut()
        }
    }
}

@Composable
private fun AutoUpdateToggle(viewModel: AppViewModel) {
    val enabled by viewModel.autoUpdateEnabled.collectAsState()
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(14.dp)
    // Refonte premium : vraie ligne de réglage (libellé, explication,
    // interrupteur à droite) au lieu d'un bouton « ON/OFF » en toutes lettres.
    val thumbOffset by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (enabled) 22.dp else 2.dp,
        animationSpec = androidx.compose.animation.core.spring(dampingRatio = 0.7f, stiffness = 500f),
        label = "auto-update-thumb",
    )
    Surface(
        onClick = { viewModel.setAutoUpdateEnabled(!enabled) },
        modifier = Modifier
            .fillMaxWidth()
            .tvFocusLift(focused = focused, shape = shape, maxScale = 1.02f, maxElevation = 8.dp)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick { viewModel.setAutoUpdateEnabled(!enabled) },
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = Color.Transparent,
            focusedContainerColor = Color.White.copy(alpha = 0.06f),
            contentColor = MovvizInk,
            focusedContentColor = MovvizInk,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, Color.White.copy(alpha = 0.4f)),
                shape = shape,
            ),
        ),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp, horizontal = 4.dp),
            verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Column(Modifier.weight(1f)) {
                Text(
                    text = "Mise à jour automatique",
                    style = TextStyle(fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = MovvizInk),
                )
                Text(
                    text = if (enabled) "Les nouvelles versions s'installent d'elles-mêmes" else "Vous choisissez quand installer",
                    style = TextStyle(fontSize = 13.sp, color = MovvizInkSoft),
                )
            }
            Box(
                modifier = Modifier
                    .width(46.dp)
                    .height(26.dp)
                    .background(
                        if (enabled) MovvizBrand else Color.White.copy(alpha = 0.15f),
                        RoundedCornerShape(13.dp),
                    ),
            ) {
                Box(
                    modifier = Modifier
                        .size(22.dp)
                        .offset(x = thumbOffset, y = 2.dp)
                        .background(Color.White, RoundedCornerShape(11.dp)),
                )
            }
        }
    }
}

/** Carte glass standard — même trio surface/bordure que le reste de l'app
 *  (voir NavRail, StatusPill) : fond sombre translucide + liseré blanc
 *  8-10%, jamais un aplat opaque. */
@Composable
private fun SettingsSection(title: String, content: @Composable ColumnScope.() -> Unit) {
    val compactPortrait = LocalConfiguration.current.let { it.screenWidthDp < 600 && it.screenHeightDp > it.screenWidthDp }
    Column {
        Text(
            text = title.uppercase(),
            style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MovvizInkSoft, letterSpacing = 1.sp),
        )
        Spacer(modifier = Modifier.height(12.dp))
        Column(
            modifier = Modifier
                .fillMaxWidth(if (compactPortrait) 1f else 0.78f)
                .background(Color.White.copy(alpha = 0.05f), RoundedCornerShape(16.dp))
                .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(16.dp))
                .padding(horizontal = if (compactPortrait) 16.dp else 22.dp, vertical = if (compactPortrait) 16.dp else 20.dp),
            content = content,
        )
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    val compactPortrait = LocalConfiguration.current.let { it.screenWidthDp < 600 && it.screenHeightDp > it.screenWidthDp }
    if (compactPortrait) Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(text = label, style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MovvizInkDim))
        Text(text = value, style = TextStyle(fontSize = 15.sp, color = MovvizInk), maxLines = 2)
    } else Row {
        Text(
            text = label,
            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Bold, color = MovvizInkDim),
            modifier = Modifier.width(180.dp),
        )
        Text(
            text = value,
            style = TextStyle(fontSize = 14.sp, color = MovvizInk),
        )
    }
}

@Composable
private fun RolePill(role: String?) {
    val (label, color) = when (role) {
        "admin" -> "Administrateur" to MovvizOk
        "user" -> "Utilisateur" to MovvizInkSoft
        else -> "—" to MovvizInkDim
    }
    Text(
        text = label,
        style = TextStyle(fontSize = 11.sp, fontWeight = FontWeight.Bold, color = color),
        modifier = Modifier
            .background(color.copy(alpha = 0.13f), RoundedCornerShape(50))
            .border(1.dp, color.copy(alpha = 0.28f), RoundedCornerShape(50))
            .padding(horizontal = 10.dp, vertical = 3.dp),
    )
}

@Composable
private fun SettingsTextField(value: String, onValueChange: (String) -> Unit, placeholder: String, password: Boolean = false) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(10.dp)
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color.White.copy(alpha = 0.06f), shape)
            .border(if (focused) 2.dp else 1.dp, if (focused) MovvizBrand else Color.White.copy(alpha = 0.12f), shape)
            .onFocusChanged { focused = it.isFocused }
            .padding(horizontal = 14.dp, vertical = 13.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        if (value.isEmpty()) Text(placeholder, style = TextStyle(fontSize = 14.sp, color = MovvizInkDim))
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = true,
            visualTransformation = if (password) PasswordVisualTransformation() else VisualTransformation.None,
            textStyle = TextStyle(fontSize = 14.sp, color = MovvizInk),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}

/** Chip de sélection focusable — même lift que les cartes posters
 *  (tvFocusLift), l'état "sélectionné" (pas juste focusé) reprend le
 *  dégradé de marque plein comme l'onglet actif du rail de navigation. */
@Composable
private fun LanguageChip(label: String, selected: Boolean, onClick: () -> Unit, focusRequester: FocusRequester? = null) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(50)
    Surface(
        onClick = onClick,
        modifier = Modifier
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            .tvFocusLift(focused = focused, shape = shape, maxScale = 1.06f, maxElevation = 12.dp)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = if (selected) MovvizBrand.copy(alpha = 0.9f) else Color.White.copy(alpha = 0.08f),
            contentColor = if (selected) Color.White else MovvizInkSoft,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, MaterialTheme.colorScheme.primary),
                shape = shape,
            ),
        ),
    ) {
        Text(
            text = label,
            style = TextStyle(fontSize = 13.sp, fontWeight = FontWeight.Bold),
            maxLines = 1,
            softWrap = false,
            modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp),
        )
    }
}

@Composable
private fun SettingsButton(text: String, dangerous: Boolean = false, onClick: () -> Unit) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(10.dp)
    val baseColor = if (dangerous) MovvizDown else Color.White
    Surface(
        onClick = onClick,
        modifier = Modifier
            .tvFocusLift(focused, shape = shape, maxScale = 1.05f, maxElevation = 12.dp)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = baseColor.copy(alpha = 0.12f),
            contentColor = baseColor,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, baseColor),
                shape = shape,
            ),
        ),
    ) {
        Text(
            text = text,
            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Bold),
            modifier = Modifier.padding(horizontal = 20.dp, vertical = 12.dp),
        )
    }
}
