/**
 * Lightweight vector winter landscape behind the desktop login card.
 * Pure SVG shapes and CSS gradients (zero blur filters, zero raster assets) for 60fps on low-end PCs.
 */
export function WinterBackdrop({ isDark }: { isDark: boolean }) {
    if (isDark) {
        return (
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(ellipse 68% 52% at 50% 24%, rgba(124, 58, 237, 0.22), transparent 72%), linear-gradient(180deg, #070a18 0%, #101730 48%, #1d284a 78%, #253459 100%)',
                    }}
                />
                <svg
                    viewBox="0 0 1440 800"
                    preserveAspectRatio="xMidYMax slice"
                    className="absolute inset-0 h-full w-full"
                >
                    <defs>
                        <mask id="winter-moon-cut">
                            <rect x="1140" y="205" width="80" height="80" fill="#ffffff" />
                            <circle cx="1194" cy="235" r="26" fill="#000000" />
                        </mask>
                    </defs>

                    {/* Soft moon halo & crisp masked crescent... */}
                    <circle cx="1180" cy="245" r="62" fill="rgba(226, 232, 255, 0.07)" />
                    <circle cx="1180" cy="245" r="30" fill="rgba(235, 240, 255, 0.94)" mask="url(#winter-moon-cut)" />

                    {/* Quiet stars... */}
                    <g fill="#E2E8F0">
                        <circle cx="112" cy="212" r="2" opacity="0.75" />
                        <circle cx="246" cy="186" r="1.5" opacity="0.55" />
                        <circle cx="364" cy="264" r="1.8" opacity="0.65" />
                        <circle cx="164" cy="318" r="1.4" opacity="0.45" />
                        <circle cx="964" cy="198" r="2" opacity="0.7" />
                        <circle cx="1058" cy="284" r="1.4" opacity="0.5" />
                        <circle cx="1312" cy="204" r="1.8" opacity="0.68" />
                        <circle cx="1348" cy="322" r="1.5" opacity="0.48" />
                    </g>

                    {/* Center subtle peaks so narrow mobile frames snowy ridges too... */}
                    <path
                        d="M0 536L164 416L336 512L494 428L640 492L720 402L814 484L1032 536L1218 408L1440 520V800H0V536Z"
                        fill="#182242"
                    />
                    {/* Snow caps on distant peaks... */}
                    <path d="M164 416L124 446L164 438L208 442L164 416Z" fill="rgba(226, 232, 240, 0.24)" />
                    <path d="M720 402L678 438L720 426L764 436L720 402Z" fill="rgba(226, 232, 240, 0.28)" />
                    <path d="M1218 408L1172 440L1218 430L1268 438L1218 408Z" fill="rgba(226, 232, 240, 0.26)" />

                    {/* Mid snowy hills... */}
                    <path d="M0 612C196 546 392 598 624 636C856 674 1148 552 1440 598V800H0V612Z" fill="#1d2b4f" />

                    {/* Minimalist pines left & right... */}
                    <g fill="#0c1428">
                        <path d="M84 534L54 606H114L84 534ZM84 568L42 666H126L84 568Z" />
                        <path d="M162 562L138 618H186L162 562ZM162 588L128 666H196L162 588Z" />
                        <path d="M236 588L218 632H254L236 588Z" />
                        <path d="M1274 548L1246 616H1302L1274 548ZM1274 580L1234 670H1314L1274 580Z" />
                        <path d="M1354 522L1322 598H1386L1354 522ZM1354 556L1310 660H1398L1354 556Z" />
                        <path d="M1202 582L1184 626H1220L1202 582Z" />
                    </g>
                    {/* Crisp snow caps on pines... */}
                    <g fill="rgba(226, 232, 248, 0.48)">
                        <path d="M84 534L69 570L84 563L99 570L84 534Z" />
                        <path d="M162 562L150 590L162 584L174 590L162 562Z" />
                        <path d="M1274 548L1260 582L1274 576L1288 582L1274 548Z" />
                        <path d="M1354 522L1338 560L1354 553L1370 560L1354 522Z" />
                    </g>

                    {/* Foreground moonlit snowbank... */}
                    <path d="M0 684C230 632 456 686 732 708C1018 730 1236 654 1440 676V800H0V684Z" fill="#2a3a63" />
                    <path d="M0 724C276 688 538 746 864 726C1124 710 1296 716 1440 704V800H0V724Z" fill="#374b78" />
                </svg>
            </div>
        );
    }

    return (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'radial-gradient(ellipse 68% 50% at 50% 24%, rgba(167, 139, 250, 0.18), transparent 72%), linear-gradient(180deg, #b8c9e6 0%, #cddaf0 42%, #e0e8f5 76%, #eef2f9 100%)',
                }}
            />
            <svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
                {/* Soft winter sun glow... */}
                <circle cx="1180" cy="248" r="70" fill="rgba(255, 255, 255, 0.3)" />
                <circle cx="1180" cy="248" r="34" fill="rgba(255, 255, 255, 0.78)" />

                {/* Distant icy-violet mountain peaks (including center peak for mobile)... */}
                <path
                    d="M0 536L164 416L336 512L494 428L640 492L720 402L814 484L1032 536L1218 408L1440 520V800H0V536Z"
                    fill="#aebfdc"
                />
                <path d="M164 416L124 446L164 438L208 442L164 416Z" fill="rgba(255, 255, 255, 0.78)" />
                <path d="M720 402L678 438L720 426L764 436L720 402Z" fill="rgba(255, 255, 255, 0.84)" />
                <path d="M1218 408L1172 440L1218 430L1268 438L1218 408Z" fill="rgba(255, 255, 255, 0.8)" />
                <path d="M494 428L462 448L494 442L528 450L494 428Z" fill="rgba(255, 255, 255, 0.62)" />

                {/* Mid frosted rolling hills... */}
                <path d="M0 612C196 546 392 598 624 636C856 674 1148 552 1440 598V800H0V612Z" fill="#cbd6ea" />

                {/* Minimalist frosted pines left & right... */}
                <g fill="#5b6f94">
                    <path d="M84 534L54 606H114L84 534ZM84 568L42 666H126L84 568Z" />
                    <path d="M162 562L138 618H186L162 562ZM162 588L128 666H196L162 588Z" />
                    <path d="M236 588L218 632H254L236 588Z" />
                    <path d="M1274 548L1246 616H1302L1274 548ZM1274 580L1234 670H1314L1274 580Z" />
                    <path d="M1354 522L1322 598H1386L1354 522ZM1354 556L1310 660H1398L1354 556Z" />
                    <path d="M1202 582L1184 626H1220L1202 582Z" />
                </g>
                {/* Snow caps on pines... */}
                <g fill="#FFFFFF" opacity="0.92">
                    <path d="M84 534L69 570L84 563L99 570L84 534Z" />
                    <path d="M162 562L150 590L162 584L174 590L162 562Z" />
                    <path d="M1274 548L1260 582L1274 576L1288 582L1274 548Z" />
                    <path d="M1354 522L1338 560L1354 553L1370 560L1354 522Z" />
                </g>

                {/* Foreground crisp white snowbanks... */}
                <path d="M0 684C230 632 456 686 732 708C1018 730 1236 654 1440 676V800H0V684Z" fill="#edf2fb" />
                <path d="M0 724C276 688 538 746 864 726C1124 710 1296 716 1440 704V800H0V724Z" fill="#ffffff" />
            </svg>
        </div>
    );
}
