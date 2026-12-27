package com.movviz.tv.ui.wizard

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.Surface
import androidx.tv.material3.Text
import com.movviz.tv.AppViewModel
import com.movviz.tv.ui.theme.MovvizTheme
import com.movviz.tv.data.ApiResult
import com.movviz.tv.ui.theme.AnimatedLogo
import com.movviz.tv.ui.theme.MovvizBrand
import com.movviz.tv.ui.theme.MovvizBrand2
import com.movviz.tv.ui.theme.MovvizDown
import com.movviz.tv.ui.theme.MovvizInk
import com.movviz.tv.ui.theme.MovvizInkDim
import com.movviz.tv.ui.theme.MovvizWordmark
import com.movviz.tv.ui.theme.tvFocusLift
import com.movviz.tv.ui.theme.tvPointerClick
import kotlinx.coroutines.launch

/**
 * Premier écran au lancement — demande l'URL/IP du serveur Movviz avant
 * tout le reste (identique au principe Plex/Jellyfin). Même composition que
 * la carte de login desktop (src/app/login/page.tsx) : logo animé + titre
 * centrés, carte semi-transparente, bouton en dégradé de marque — plutôt
 * qu'un formulaire nu plaqué à gauche sur fond noir uni.
 */
@Composable
fun WizardScreen(viewModel: AppViewModel, onConnected: () -> Unit) {
    var url by remember { mutableStateOf("") }
    var testing by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    // BasicTextField avale les touches directionnelles et ne redonne jamais
    // le focus au bouton en dessous via le D-pad — confirmé sur émulateur
    // télécommande, pas une supposition. focusProperties{down=...} force
    // explicitement la sortie du champ vers le bouton.
    val connectButtonFocus = remember { FocusRequester() }
    val urlFieldFocus = remember { FocusRequester() }

    // Guide officiel navigation TV : rien ne garantit qu'un élément ait le
    // focus au lancement d'un écran Compose — sans cette demande explicite,
    // le premier appui D-pad de l'utilisateur tombe dans le vide. Le champ
    // existe dès la première composition ici (pas de donnée async à
    // attendre), donc LaunchedEffect(Unit) est correct.
    LaunchedEffect(Unit) { urlFieldFocus.requestFocus() }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        // Carte ancrée en haut : le clavier TV s'ouvre dès l'arrivée (le champ
        // a le focus) et occupe la moitié basse. Centrée, la carte laissait le
        // champ d'adresse à moitié recouvert — on tapait sans voir sa saisie.
        contentAlignment = Alignment.TopCenter,
    ) {
        Column(
            modifier = Modifier
                .padding(top = 48.dp)
                .width(390.dp)
                .background(Color.White.copy(alpha = 0.05f), RoundedCornerShape(18.dp))
                .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(18.dp))
                .padding(30.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            AnimatedLogo(size = 42.dp)
            Spacer(Modifier.height(9.dp))
            MovvizWordmark()
            Spacer(Modifier.height(2.dp))
            Text(
                text = "MEDIA CORE",
                style = TextStyle(fontSize = 8.sp, fontWeight = FontWeight.Bold, color = MovvizInkDim, letterSpacing = 2.sp),
            )
            Spacer(Modifier.height(15.dp))
            Text(
                text = "À quelle adresse se trouve ton serveur ?",
                style = TextStyle(fontSize = 11.sp, color = MovvizInkDim),
            )
            Spacer(Modifier.height(21.dp))

            TvTextField(
                value = url,
                onValueChange = { url = it; error = null },
                placeholder = "192.168.1.42:9810",
                nextFocus = connectButtonFocus,
                focusRequester = urlFieldFocus,
            )

            if (error != null) {
                Spacer(Modifier.height(9.dp))
                Text(
                    text = error!!,
                    style = TextStyle(fontSize = 10.sp, fontWeight = FontWeight.SemiBold, color = MovvizDown),
                )
            }

            Spacer(Modifier.height(15.dp))

            GradientButton(
                text = if (testing) "Connexion..." else "Se connecter",
                enabled = !testing,
                focusRequester = connectButtonFocus,
                onClick = {
                    if (testing) return@GradientButton
                    testing = true
                    error = null
                    scope.launch {
                        when (val result = viewModel.testAndSaveServerUrl(url)) {
                            is ApiResult.Success -> onConnected()
                            is ApiResult.Failure -> error = "Connexion impossible : ${result.message}"
                            ApiResult.Unauthorized -> onConnected() // ne devrait pas arriver ici, traité côté repo
                        }
                        testing = false
                    }
                },
            )
        }
    }
}

/** Champ de texte minimal pensé D-pad : focus visible via une bordure au
 *  dégradé de marque (le clavier système Android TV s'ouvre automatiquement
 *  quand ce composable prend le focus et que l'utilisateur appuie sur OK). */
@Composable
fun TvTextField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    nextFocus: FocusRequester,
    focusRequester: FocusRequester? = null,
) {
    var focused by remember { mutableStateOf(false) }
    val keyboardController = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = if (focused) 2.dp else 1.dp,
                color = if (focused) MaterialTheme.colorScheme.primary else MovvizInk.copy(alpha = 0.12f),
                shape = RoundedCornerShape(9.dp),
            )
            .background(Color.Black.copy(alpha = 0.3f), RoundedCornerShape(9.dp))
            .onFocusChanged { focused = it.isFocused }
            .padding(horizontal = 12.dp, vertical = 11.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        if (value.isEmpty()) {
            Text(text = placeholder, style = TextStyle(fontSize = 12.sp, color = MovvizInkDim))
        }
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            textStyle = TextStyle(fontSize = 12.sp, color = MovvizInk),
            singleLine = true,
            // Sans imeAction/onDone, le bouton coche du clavier virtuel
            // n'a AUCUNE action assignée et ne referme donc jamais le
            // clavier — confirmé en testant : cliquer dessus ne réagissait
            // pas. Déplacer le focus (comme la flèche bas) fait sortir le
            // champ de saisie, ce qui referme le clavier automatiquement.
            keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(keyboardType = androidx.compose.ui.text.input.KeyboardType.Uri, imeAction = androidx.compose.ui.text.input.ImeAction.Done),
            keyboardActions = androidx.compose.foundation.text.KeyboardActions(onDone = {
                nextFocus.requestFocus()
                keyboardController?.hide()
            }),
            // focusProperties{down=...} seul ne suffit pas : BasicTextField
            // avale la touche bas (déplacement de curseur) avant qu'elle
            // n'atteigne le système de recherche de focus — confirmé en
            // testant sur un vrai émulateur télécommande, le focus restait
            // bloqué dans le champ indéfiniment. onPreviewKeyEvent intercepte
            // la touche AVANT le champ de texte et déplace le focus lui-même.
            modifier = Modifier
                .fillMaxWidth()
                .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
                .focusProperties { down = nextFocus }
                .onPreviewKeyEvent { event ->
                    if (event.type == KeyEventType.KeyDown && event.key == Key.DirectionDown) {
                        nextFocus.requestFocus()
                        true
                    } else {
                        false
                    }
                },
        )
    }
}

/** Bouton principal en dégradé de marque, pleine largeur — même traitement
 *  visuel que .brand-gradient côté web, adapté en Surface focusable TV. */
@Composable
fun GradientButton(text: String, enabled: Boolean = true, focusRequester: FocusRequester? = null, onClick: () -> Unit) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(9.dp)
    Surface(
        onClick = onClick,
        enabled = enabled,
        modifier = Modifier
            .fillMaxWidth()
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            // tvFocusLift (Theme.kt) avant le .background() : l'ombre portée
            // du lift doit apparaître SOUS le dégradé, pas par-dessus — même
            // pattern que le reste de l'appli, plus le simple scale() isolé
            // d'avant qui ne donnait aucune impression de profondeur.
            .tvFocusLift(focused, shape = shape)
            .background(Brush.horizontalGradient(listOf(MovvizTheme.palette.brand, MovvizTheme.palette.brand2)), shape)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = Color.Transparent,
            focusedContainerColor = Color.Transparent,
            pressedContainerColor = Color.Transparent,
            contentColor = Color.White,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, Color.White),
                shape = shape,
            ),
        ),
    ) {
        Box(modifier = Modifier.fillMaxWidth().padding(vertical = 11.dp), contentAlignment = Alignment.Center) {
            Text(text = text, style = TextStyle(fontSize = 11.sp, fontWeight = FontWeight.Bold))
        }
    }
}
